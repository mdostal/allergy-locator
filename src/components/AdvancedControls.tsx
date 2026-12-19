"use client";

import { DEFAULT_MODEL_SETTINGS, type ModelSettings } from "@/lib/model-settings";

interface Props {
  settings: ModelSettings;
  onChange: (next: ModelSettings) => void;
}

export function AdvancedControls({ settings, onChange }: Props) {
  function update<K extends keyof ModelSettings>(key: K, value: ModelSettings[K]) {
    onChange({ ...settings, [key]: value });
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border-subtle bg-surface-subtle/40 p-3 text-xs">
      <div className="flex items-center justify-between">
        <p className="font-semibold text-text-primary">Advanced: live model parameters</p>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_MODEL_SETTINGS)}
          className="font-medium text-text-link hover:underline"
        >
          Reset
        </button>
      </div>

      <label className="flex flex-col gap-1">
        <span className="flex justify-between font-medium text-text-secondary">
          <span>Season curve strength</span>
          <span className="font-mono tabular-nums">{Math.round(settings.seasonStrength * 100)}%</span>
        </span>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={settings.seasonStrength}
          onChange={(e) => update("seasonStrength", Number(e.target.value))}
          className="accent-brand-primary"
        />
        <span className="text-text-muted">
          0% = no seasonality (every month reads like the annual peak); 100% = the full modeled curve.
        </span>
      </label>

      <label className="flex flex-col gap-1">
        <span className="flex justify-between font-medium text-text-secondary">
          <span>Gradient smoothness (IDW power)</span>
          <span className="font-mono tabular-nums">{settings.idwPower.toFixed(1)}</span>
        </span>
        <input
          type="range"
          min={1}
          max={4}
          step={0.1}
          value={settings.idwPower}
          onChange={(e) => update("idwPower", Number(e.target.value))}
          className="accent-brand-primary"
        />
        <span className="text-text-muted">
          Lower = smoother blending between sample points; higher = tighter, more distinct regions.
        </span>
      </label>

      <label className="flex flex-col gap-1">
        <span className="flex justify-between font-medium text-text-secondary">
          <span>Overlapping-layer opacity</span>
          <span className="font-mono tabular-nums">{Math.round(settings.layerOpacity * 100)}%</span>
        </span>
        <input
          type="range"
          min={0.3}
          max={1}
          step={0.05}
          value={settings.layerOpacity}
          onChange={(e) => update("layerOpacity", Number(e.target.value))}
          className="accent-brand-primary"
        />
        <span className="text-text-muted">Per-layer opacity when 2+ allergens are active at once.</span>
      </label>

      <div className="flex flex-col gap-1.5 text-text-primary">
        <span className="font-medium text-text-secondary">&ldquo;My map&rdquo; combination method</span>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="radio"
            name="combinationMethod"
            checked={settings.combinationMethod === "noisy-or"}
            onChange={() => update("combinationMethod", "noisy-or")}
            className="accent-brand-primary"
          />
          Noisy-OR — compounding independent risk (default)
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="radio"
            name="combinationMethod"
            checked={settings.combinationMethod === "average"}
            onChange={() => update("combinationMethod", "average")}
            className="accent-brand-primary"
          />
          Sensitivity-weighted average
        </label>
      </div>
    </div>
  );
}
