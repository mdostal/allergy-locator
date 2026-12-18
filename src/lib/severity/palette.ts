/**
 * Per-allergen and composite severity color scales.
 *
 * - Single-allergen overlays (`intensityColor`): single-hue sequential ramps
 *   with monotonic lightness (93% -> 28%) so magnitude always reads via
 *   luminance, not hue alone.
 * - Composite & care-access scale (`compositeColor`): colorblind-safe
 *   perceptually monotonic sequential ramp moving from cool pale teal (#E2F4F0)
 *   through seafoam teal (#68C7B8), warm ochre amber (#E5A93B), and burnt
 *   terracotta (#D95F2B) to deep berry-crimson (#7F1D48). Avoids red-green
 *   luminance collisions under deuteranopia, protanopia, and tritanopia.
 */

const BASE_SATURATION = 68;
const BASE_LIGHTNESS = 45;

/** Grass is pinned to its established green (hue 142) for visual continuity. */
const GRASS_HUE = 142;

export function hueForIndex(index: number, total: number): number {
  if (index === 0) return GRASS_HUE;
  const step = 360 / Math.max(total, 1);
  return (GRASS_HUE + step * index) % 360;
}

export function baseColorForIndex(index: number, total: number): string {
  const hue = hueForIndex(index, total);
  return `hsl(${hue.toFixed(1)} ${BASE_SATURATION}% ${BASE_LIGHTNESS}%)`;
}

function parseHslHue(hslString: string): number {
  const match = hslString.match(/hsl\(([\d.]+)/);
  return match ? parseFloat(match[1]) : 0;
}

/**
 * value: 0-100 severity. Monotonic lightness sequential ramp (93% -> 28%).
 */
export function intensityColor(baseColor: string, value: number): string {
  const hue = parseHslHue(baseColor);
  const clamped = Math.max(0, Math.min(100, value));
  const lightness = 93 - (clamped / 100) * 65;
  return `hsl(${hue.toFixed(1)} ${BASE_SATURATION}% ${lightness.toFixed(1)}%)`;
}

const intensityFnCache = new Map<string, (value: number) => string>();

/** Stable cached colorizer per baseColor so React.memo on HeatmapLayer never
 * re-interpolates on unrelated state updates like clicking a city. */
export function getIntensityColorizer(baseColor: string): (value: number) => string {
  let fn = intensityFnCache.get(baseColor);
  if (!fn) {
    fn = (value: number) => intensityColor(baseColor, value);
    intensityFnCache.set(baseColor, fn);
  }
  return fn;
}

export const NO_DATA_COLOR = "hsl(150 8% 82%)";

/** Subtle click-target fill for city markers over a continuous gradient. */
export const HEATMAP_MARKER_FILL = "rgba(15, 28, 21, 0.56)";

// Colorblind-safe sequential stops: [value, r, g, b]
// Monotonic relative luminance from ~0.88 down to ~0.06 across 0 -> 100.
const CVD_SAFE_STOPS: ReadonlyArray<readonly [number, number, number, number]> = [
  [0, 226, 244, 240],   // #E2F4F0 minimal (cool pale mint-teal)
  [25, 104, 199, 184],  // #68C7B8 low (seafoam teal)
  [50, 229, 169, 59],   // #E5A93B moderate (warm ochre amber)
  [75, 217, 95, 43],    // #D95F2B high (burnt terracotta)
  [100, 127, 29, 72],   // #7F1D48 severe (deep berry-crimson)
];

export function compositeRgb(value: number): [number, number, number] {
  const clamped = Math.max(0, Math.min(100, value));
  for (let i = 0; i < CVD_SAFE_STOPS.length - 1; i++) {
    const [v0, r0, g0, b0] = CVD_SAFE_STOPS[i];
    const [v1, r1, g1, b1] = CVD_SAFE_STOPS[i + 1];
    if (clamped <= v1) {
      const t = (clamped - v0) / (v1 - v0);
      return [
        Math.round(r0 + (r1 - r0) * t),
        Math.round(g0 + (g1 - g0) * t),
        Math.round(b0 + (b1 - b0) * t),
      ];
    }
  }
  const last = CVD_SAFE_STOPS[CVD_SAFE_STOPS.length - 1];
  return [last[1], last[2], last[3]];
}

/**
 * Colorblind-safe composite severity ramp (teal -> amber -> terracotta -> berry-crimson).
 * Separates tiers by both monotonic luminance and blue-yellow chroma so it stays
 * legible under deuteranopia, protanopia, and tritanopia.
 */
export function compositeColor(value: number): string {
  const [r, g, b] = compositeRgb(value);
  return `rgb(${r} ${g} ${b})`;
}

/** Parse rgb(...) or hsl(...) color string to packed little-endian ABGR Uint32
 * for fast ImageData pixel rendering in HeatmapLayer. */
export function cssColorToRgba(css: string): [number, number, number] {
  const rgbMatch = css.match(/rgb\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/);
  if (rgbMatch) {
    return [Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3])];
  }
  const hslMatch = css.match(/hsl\(\s*([\d.]+)[,\s]+([\d.]+)%[,\s]+([\d.]+)%/);
  if (hslMatch) {
    const h = ((Number(hslMatch[1]) % 360) + 360) % 360;
    const s = Number(hslMatch[2]) / 100;
    const l = Number(hslMatch[3]) / 100;
    const c = (1 - Math.abs(2 * l - 1)) * s;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = l - c / 2;
    let r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; }
    else if (h < 120) { r = x; g = c; }
    else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; }
    else if (h < 300) { r = x; b = c; }
    else { r = c; b = x; }
    return [
      Math.round((r + m) * 255),
      Math.round((g + m) * 255),
      Math.round((b + m) * 255),
    ];
  }
  return [128, 128, 128];
}
