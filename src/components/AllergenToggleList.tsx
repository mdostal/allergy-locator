"use client";

import { useMemo, useState } from "react";
import { ALLERGENS, type AllergenCategory } from "@/lib/allergens/registry";

interface Props {
  active: Set<string>;
  onToggle: (allergenId: string) => void;
  onToggleGroup?: (allergenIds: string[], enable: boolean) => void;
  onClearAll?: () => void;
}

const CATEGORY_LABELS: Record<AllergenCategory, string> = {
  grass: "Grasses",
  weed: "Weeds",
  tree: "Trees",
  mold: "Mold",
};

const CATEGORY_CODE: Record<AllergenCategory, string> = {
  grass: "G",
  weed: "W",
  tree: "T",
  mold: "M",
};

const CATEGORY_ORDER: AllergenCategory[] = ["grass", "weed", "tree", "mold"];

export function AllergenToggleList({ active, onToggle, onToggleGroup, onClearAll }: Props) {
  const [query, setQuery] = useState("");
  const normalized = query.trim().toLowerCase();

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
          Allergens{active.size > 0 ? ` (${active.size} active)` : ""}
        </h2>
        {active.size > 0 && onClearAll && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium text-text-link hover:underline"
          >
            Clear all
          </button>
        )}
      </div>

      <input
        id="allergen-filter-input"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filter allergens… (press /)"
        aria-label="Filter allergens"
        className="min-h-[40px] w-full rounded-lg border border-border-default bg-surface-canvas px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted"
      />

      <div className="flex max-h-[26rem] flex-col gap-3 overflow-y-auto pr-1">
        {CATEGORY_ORDER.filter((category) => grouped.has(category)).map((category) => {
          const items = grouped.get(category) ?? [];
          const allActive = items.length > 0 && items.every((a) => active.has(a.id));
          return (
            <fieldset key={category} className="flex flex-col gap-0.5">
              <div className="mb-1 flex items-center justify-between gap-2 px-1">
                <legend className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
                  {CATEGORY_LABELS[category]}
                </legend>
                {onToggleGroup && items.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onToggleGroup(
                        items.map((a) => a.id),
                        !allActive,
                      )
                    }
                    className="text-xs font-medium text-text-link hover:underline"
                  >
                    {allActive ? "Clear" : "Select all"}
                  </button>
                )}
              </div>
              {items.map((allergen) => {
                const checked = active.has(allergen.id);
                const inputId = `allergen-toggle-${allergen.id}`;
                return (
                  <div
                    key={allergen.id}
                    className={`ui-press flex min-h-[44px] items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm ${
                      checked
                        ? "bg-surface-subtle font-medium text-text-primary ring-1 ring-border-strong"
                        : "text-text-primary hover:bg-surface-subtle/70"
                    }`}
                  >
                    <input
                      id={inputId}
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggle(allergen.id)}
                      className="h-4 w-4 shrink-0 cursor-pointer rounded accent-brand-primary"
                    />
                    <span
                      className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-bold text-white ring-1 ring-black/20 dark:ring-white/25"
                      style={{ backgroundColor: allergen.color }}
                      aria-hidden="true"
                    >
                      {CATEGORY_CODE[category]}
                    </span>
                    <label
                      htmlFor={inputId}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-1.5 py-2"
                    >
                      <span className="min-w-0 truncate">{allergen.label}</span>
                      {allergen.confidence === "modeled" && (
                        <span className="shrink-0 text-xs text-text-muted">(modeled)</span>
                      )}
                    </label>
                    {allergen.confidence === "personal-fit" && (
                      <span
                        className="shrink-0 rounded-full bg-[var(--badge-personal-fit-bg)] px-2 py-0.5 text-xs font-medium text-[var(--badge-personal-fit-fg)]"
                        title="Fit to one person's logged reactions, not tested on anyone else"
                      >
                        fit to 1 person
                      </span>
                    )}
                  </div>
                );
              })}
            </fieldset>
          );
        })}
        {grouped.size === 0 && (
          <p className="py-3 text-center text-xs text-text-muted">
            No allergens match &ldquo;{query}&rdquo;.
          </p>
        )}
      </div>
    </div>
  );
}
