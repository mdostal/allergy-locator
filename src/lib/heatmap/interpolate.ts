/**
 * Inverse-distance weighting (IDW) over scattered city + county points to form
 * a continuous US severity surface.
 *
 * Performance architecture:
 * - Spatial bucketing uses flat numeric arrays (zero string key allocations).
 * - `interpolateGridFlat` caches the precomputed neighbor indices and normalized
 *   IDW weights per coordinate layout + IDW power. Because the 3,311 county+city
 *   (x, y) coordinates never change when switching allergens, scrubbing months, or
 *   adjusting sensitivity sliders, subsequent frames evaluate ~5,760 cells in
 *   < 1 ms instead of re-indexing and calling Math.pow hundreds of thousands of times.
 */

export interface DataPoint {
  x: number;
  y: number;
  value: number;
}

export interface GridCell {
  value: number | null;
}

export interface GridOptions {
  cols: number;
  rows: number;
  width: number;
  height: number;
  power?: number;
}

const DEFAULT_POWER = 2.5;
const SPATIAL_BUCKET_COUNT = 20;
const MIN_NEARBY_POINTS = 12;

interface WeightPlan {
  pointCount: number;
  x0: number;
  y0: number;
  xMid: number;
  yMid: number;
  xLast: number;
  yLast: number;
  cols: number;
  rows: number;
  width: number;
  height: number;
  power: number;
  /** Offset into `indices` / `weights` for cell i; cell i uses [offsets[i], offsets[i+1]). */
  offsets: Int32Array;
  /** Exact-hit index (>=0) if a cell lands right on top of a point, else -1. */
  exactHit: Int32Array;
  indices: Uint32Array;
  weights: Float32Array;
}

const WEIGHT_PLAN_CACHE_MAX = 8;
const weightPlanCache: WeightPlan[] = [];

function buildFlatSpatialBuckets(points: DataPoint[], width: number, height: number): number[][] {
  const N = SPATIAL_BUCKET_COUNT;
  const buckets: number[][] = Array.from({ length: N * N }, () => []);
  const bw = width / N;
  const bh = height / N;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const bx = Math.min(N - 1, Math.max(0, Math.floor(p.x / bw)));
    const by = Math.min(N - 1, Math.max(0, Math.floor(p.y / bh)));
    buckets[by * N + bx].push(i);
  }
  return buckets;
}

function getOrBuildWeightPlan(points: DataPoint[], options: GridOptions): WeightPlan {
  const { cols, rows, width, height, power = DEFAULT_POWER } = options;
  const n = points.length;
  const mid = n >> 1;
  const x0 = points[0].x;
  const y0 = points[0].y;
  const xMid = points[mid].x;
  const yMid = points[mid].y;
  const xLast = points[n - 1].x;
  const yLast = points[n - 1].y;

  for (let i = 0; i < weightPlanCache.length; i++) {
    const plan = weightPlanCache[i];
    if (
      plan.pointCount === n &&
      plan.cols === cols &&
      plan.rows === rows &&
      plan.width === width &&
      plan.height === height &&
      plan.power === power &&
      plan.x0 === x0 &&
      plan.y0 === y0 &&
      plan.xMid === xMid &&
      plan.yMid === yMid &&
      plan.xLast === xLast &&
      plan.yLast === yLast
    ) {
      return plan;
    }
  }

  const totalCells = cols * rows;
  const offsets = new Int32Array(totalCells + 1);
  const exactHit = new Int32Array(totalCells);
  exactHit.fill(-1);

  const useSpatial = n > MIN_NEARBY_POINTS;
  const buckets = useSpatial ? buildFlatSpatialBuckets(points, width, height) : null;
  const N = SPATIAL_BUCKET_COUNT;
  const bw = width / N;
  const bh = height / N;
  const cellWidth = width / cols;
  const cellHeight = height / rows;
  const halfPower = power / 2;

  const idxChunks: number[] = [];
  const wChunks: number[] = [];
  const nearby: number[] = [];

  for (let r = 0; r < rows; r++) {
    const cy = (r + 0.5) * cellHeight;
    const by = Math.min(N - 1, Math.max(0, Math.floor(cy / bh)));
    for (let c = 0; c < cols; c++) {
      const cellIdx = r * cols + c;
      offsets[cellIdx] = idxChunks.length;
      const cx = (c + 0.5) * cellWidth;

      let candidates: number[];
      if (buckets) {
        const bx = Math.min(N - 1, Math.max(0, Math.floor(cx / bw)));
        nearby.length = 0;
        let radius = 1;
        while (radius <= N) {
          nearby.length = 0;
          const xMin = Math.max(0, bx - radius);
          const xMax = Math.min(N - 1, bx + radius);
          const yMin = Math.max(0, by - radius);
          const yMax = Math.min(N - 1, by + radius);
          for (let yy = yMin; yy <= yMax; yy++) {
            const rowBase = yy * N;
            for (let xx = xMin; xx <= xMax; xx++) {
              const b = buckets[rowBase + xx];
              for (let k = 0; k < b.length; k++) nearby.push(b[k]);
            }
          }
          if (nearby.length >= MIN_NEARBY_POINTS) break;
          radius++;
        }
        candidates = nearby;
      } else {
        nearby.length = 0;
        for (let i = 0; i < n; i++) nearby.push(i);
        candidates = nearby;
      }

      let hit = -1;
      let weightSum = 0;
      const start = idxChunks.length;
      for (let k = 0; k < candidates.length; k++) {
        const pi = candidates[k];
        const p = points[pi];
        const dx = cx - p.x;
        const dy = cy - p.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < 0.01) {
          hit = pi;
          break;
        }
        const w = 1 / Math.pow(d2, halfPower);
        idxChunks.push(pi);
        wChunks.push(w);
        weightSum += w;
      }

      if (hit >= 0) {
        idxChunks.length = start;
        wChunks.length = start;
        exactHit[cellIdx] = hit;
      } else if (weightSum > 0) {
        const inv = 1 / weightSum;
        for (let k = start; k < wChunks.length; k++) {
          wChunks[k] *= inv;
        }
      }
    }
  }
  offsets[totalCells] = idxChunks.length;

  const plan: WeightPlan = {
    pointCount: n,
    x0,
    y0,
    xMid,
    yMid,
    xLast,
    yLast,
    cols,
    rows,
    width,
    height,
    power,
    offsets,
    exactHit,
    indices: Uint32Array.from(idxChunks),
    weights: Float32Array.from(wChunks),
  };

  if (weightPlanCache.length >= WEIGHT_PLAN_CACHE_MAX) {
    weightPlanCache.shift();
  }
  weightPlanCache.push(plan);
  return plan;
}

/**
 * Fast flat-buffer interpolation for HeatmapLayer canvas rendering.
 * Returns a Float32Array of length `rows * cols` (NaN when `points` is empty).
 */
export function interpolateGridFlat(points: DataPoint[], options: GridOptions): Float32Array {
  const { cols, rows } = options;
  const totalCells = cols * rows;
  const out = new Float32Array(totalCells);
  if (points.length === 0) {
    out.fill(Number.NaN);
    return out;
  }

  const plan = getOrBuildWeightPlan(points, options);
  const { offsets, exactHit, indices, weights } = plan;

  for (let i = 0; i < totalCells; i++) {
    const hit = exactHit[i];
    if (hit >= 0) {
      out[i] = points[hit].value;
      continue;
    }
    const start = offsets[i];
    const end = offsets[i + 1];
    let sum = 0;
    for (let k = start; k < end; k++) {
      sum += weights[k] * points[indices[k]].value;
    }
    out[i] = sum;
  }

  return out;
}

/**
 * Returns a `rows`-by-`cols` matrix of interpolated values across the
 * `width`x`height` coordinate space. Preserved for full compatibility with
 * unit tests and callers expecting GridCell[][].
 */
export function buildInterpolationGrid(points: DataPoint[], options: GridOptions): GridCell[][] {
  const { cols, rows } = options;
  const grid: GridCell[][] = [];

  if (points.length === 0) {
    for (let r = 0; r < rows; r++) {
      grid.push(Array.from({ length: cols }, () => ({ value: null })));
    }
    return grid;
  }

  const flat = interpolateGridFlat(points, options);
  for (let r = 0; r < rows; r++) {
    const row: GridCell[] = new Array(cols);
    const base = r * cols;
    for (let c = 0; c < cols; c++) {
      const v = flat[base + c];
      row[c] = { value: Number.isNaN(v) ? null : v };
    }
    grid.push(row);
  }

  return grid;
}
