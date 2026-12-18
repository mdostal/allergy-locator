"use client";

import { useMemo, useState } from "react";
import { ALLERGENS, type AllergenCategory } from "@/lib/allergens/registry";
import authorPreset from "@data/presets/author.json";

interface Props {
  sensitivities: Record<string, number>;
  onChange: (allergenId: string, value: number) => void;
  onApplyBulk?: (next: Record<string, number>) => void;
  onLoadPreset: () => void;
  onClearAll?: () => void;
}

const CATEGORY_LABELS: Record<AllergenCategory, string> = {
  grass: "Grasses",
  weed: "Weeds",
  tree: "Trees",
  mold: "Mold",
};

const CATEGORY_ORDER: AllergenCategory[] = ["grass", "weed", "tree", "mold"];

const QUICK_PRESETS: Array<{ label: string; values: Record<string, number> }> = [
  { label: "Spring trees & grass", values: { grass: 75, "red-oak": 70, birch: 65, maple: 55 } },
  { label: "Late-summer weeds", values: { ragweed: 85, sagebrush: 65, mugwort: 60 } },
];

export function SensitivitySliders({
  sensitivities,
  onChange,
  onApplyBulk,
  onLoadPreset,
  onClearAll,
}: Props) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();

  const activeCount = useMemo(
    () => Object.values(sensitivities).filter((v) => v > 0).length,
    [sensitivities],
  );

  const grouped = useMemo(() => {
    const byCategory = new Map<AllergenCategory, typeof ALLERGENS>();
    for (const allergen of ALLERGENS) {
      if (normalized && !allergen.label.toLowerCase().includes(normalized)) continue;
      const list = byCategory.get(allergen.category) ?? [];
      list.push(allergen);
      byCategory.set(allergen.category, list);
    }
    return byCategory;
  }, [normalized]);

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border-default bg-surface-card p-3 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
          Your sensitivities{activeCount > 0 ? ` (${activeCount} set)` : ""}
        </h2>
        {activeCount > 0 && onClearAll && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-text-link hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <button
          type="button"
          onClick={onLoadPreset}
          className="ui-press min-h-[40px] w-full rounded-lg bg-brand-primary px-3 py-2 text-xs font-semibold text-brand-primary-fg hover:bg-brand-primary-hover"
        >
          Load {authorPreset.label}
        </button>
        {onApplyBulk && (
          <div className="grid grid-cols-2 gap-1.5">
            {QUICK_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => onApplyBulk(preset.values)}
                className="ui-press min-h-[36px] rounded-lg border border-border-default bg-surface-canvas px-2 py-1 text-xs font-medium text-text-primary hover:bg-surface-subtle"
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
      </div>

      <input
        id="allergen-filter-input"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filter sensitivities… (press /)"
        aria-label="Filter sensitivities"
        className="min-h-[40px] w-full rounded-lg border border-border-default bg-surface-canvas px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted"
      />

      <div className="flex max-h-[26rem] flex-col gap-3 overflow-y-auto pr-1">
        {CATEGORY_ORDER.filter((category) => grouped.has(category)).map((category) => (
          <fieldset key={category} className="flex flex-col gap-2">
            <legend className="mb-0.5 px-0.5 text-xs font-semibold uppercase tracking-wide text-text-secondary">
              {CATEGORY_LABELS[category]}
            </legend>
            {(grouped.get(category) ?? []).map((allergen) => {
              const value = sensitivities[allergen.id] ?? 0;
              return (
                <label key={allergen.id} className="flex flex-col gap-1 rounded-lg px-1 py-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="flex min-w-0 items-center gap-1.5 font-medium text-text-primary">
                      <span
                        className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/15"
                        style={{ backgroundColor: allergen.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate">{allergen.label}</span>
                      {allergen.confidence === "modeled" && (
                        <span className="shrink-0 font-normal text-text-muted">(modeled)</span>
                      )}
                    </span>
                    <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-text-secondary">
                      {value}
                    </span>
                  </div>
                  <input
                    id={`sensitivity-${allergen.id}`}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={value}
                    aria-label={allergen.label}
                    onChange={(e) => onChange(allergen.id, Number(e.target.value))}
                    className="h-2 w-full cursor-pointer accent-brand-primary"
                  />
                </label>
              );
            })}
          </fieldset>
        ))}
      </div>
    </div>
  );
}
