"use client";

import { memo, useEffect, useRef } from "react";
import statePaths from "@data/us_state_paths.json";
import { interpolateGridFlat, type DataPoint } from "@/lib/heatmap/interpolate";
import { cssColorToRgba } from "@/lib/severity/palette";

const { viewBox, paths } = statePaths as { viewBox: string; paths: Record<string, string> };
const [, , VB_WIDTH, VB_HEIGHT] = viewBox.split(" ").map(Number);

const CLIP_PATH_D = Object.values(paths).join(" ");
let cachedClipPath: Path2D | null = null;
function getClipPath(): Path2D {
  if (!cachedClipPath) {
    cachedClipPath = new Path2D(CLIP_PATH_D);
  }
  return cachedClipPath;
}

const COLS = 96;
const ROWS = 60;

// Cached 101-entry RGBA LUT per colorizer function (little-endian ABGR for Uint32Array)
const colorLutCache = new WeakMap<(value: number) => string, Uint32Array>();
function getColorLut(colorForValue: (value: number) => string): Uint32Array {
  let lut = colorLutCache.get(colorForValue);
  if (!lut) {
    lut = new Uint32Array(101);
    for (let v = 0; v <= 100; v++) {
      const [r, g, b] = cssColorToRgba(colorForValue(v));
      lut[v] = (255 << 24) | (b << 16) | (g << 8) | r;
    }
    colorLutCache.set(colorForValue, lut);
  }
  return lut;
}

interface Props {
  points: DataPoint[];
  colorForValue: (value: number) => string;
  opacity?: number;
  power?: number;
}

/**
 * Fast clipped canvas heatmap using cached IDW spatial weights, a 101-entry
 * RGBA LUT, and direct ImageData blitting (bilinear upscaling via drawImage).
 * Wrapped in React.memo so selecting cities or opening panels never triggers
 * unnecessary canvas redraws.
 */
export const HeatmapLayer = memo(function HeatmapLayer({
  points,
  colorForValue,
  opacity = 1,
  power,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const imageDataRef = useRef<ImageData | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    if (canvas.width !== VB_WIDTH || canvas.height !== VB_HEIGHT) {
      canvas.width = VB_WIDTH;
      canvas.height = VB_HEIGHT;
    }
    ctx.clearRect(0, 0, VB_WIDTH, VB_HEIGHT);
    if (points.length === 0) return;

    const flat = interpolateGridFlat(points, {
      cols: COLS,
      rows: ROWS,
      width: VB_WIDTH,
      height: VB_HEIGHT,
      power,
    });

    if (!offscreenRef.current) {
      const off = document.createElement("canvas");
      off.width = COLS;
      off.height = ROWS;
      offscreenRef.current = off;
    }
    const offCtx = offscreenRef.current.getContext("2d");
    if (!offCtx) return;

    if (!imageDataRef.current) {
      imageDataRef.current = offCtx.createImageData(COLS, ROWS);
    }
    const imgData = imageDataRef.current;
    const pixels = new Uint32Array(imgData.data.buffer);
    const lut = getColorLut(colorForValue);

    for (let i = 0; i < flat.length; i++) {
      const v = flat[i];
      if (Number.isNaN(v)) {
        pixels[i] = 0;
      } else {
        const idx = v <= 0 ? 0 : v >= 100 ? 100 : Math.round(v);
        pixels[i] = lut[idx];
      }
    }

    offCtx.putImageData(imgData, 0, 0);

    ctx.save();
    ctx.clip(getClipPath());
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(offscreenRef.current, 0, 0, VB_WIDTH, VB_HEIGHT);
    ctx.restore();
  }, [points, colorForValue, power]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      data-testid="heatmap-canvas"
      style={{ opacity }}
      className="transition-opacity duration-200 motion-reduce:transition-none map-layer-fade pointer-events-none absolute inset-0 h-full w-full rounded-lg [filter:blur(2px)]"
    />
  );
});
