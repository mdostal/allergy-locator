"use client";

import type { SavedProfile } from "@/lib/profiles";
import type { OverlayCombination } from "@/lib/severity/combine-profiles";

export type CompareView = OverlayCombination | "side-by-side";

interface Props {
  profiles: SavedProfile[];
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  view: CompareView;
  onViewChange: (view: CompareView) => void;
}

const VIEWS: Array<{ value: CompareView; label: string }> = [
  { value: "max", label: "Worst-case" },
  { value: "noisy-or", label: "Noisy-OR" },
  { value: "side-by-side", label: "Side-by-side" },
];

export function ProfileCompare({ profiles, selectedIds, onToggle, view, onViewChange }: Props) {
  const selectedCount = selectedIds.size;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border-default bg-surface-card p-4 text-sm shadow-sm">
      <h3 className="font-semibold text-text-primary">Compare profiles</h3>
      {profiles.length < 2 ? (
        <p className="text-xs text-text-muted">
          Save at least 2 profiles above to compare them on the map together.
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-1.5">
            {profiles.map((profile) => (
              <li key={profile.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id={`compare-${profile.id}`}
                  checked={selectedIds.has(profile.id)}
                  onChange={() => onToggle(profile.id)}
                  className="h-4 w-4 accent-brand-primary"
                />
                <label htmlFor={`compare-${profile.id}`} className="cursor-pointer text-xs font-medium text-text-primary">
                  {profile.name}
                </label>
              </li>
            ))}
          </ul>

          {selectedCount >= 2 && (
            <div
              role="tablist"
              aria-label="Compare view"
              className="flex gap-1 rounded-lg border border-border-default bg-surface-canvas p-1"
            >
              {VIEWS.map((option) => {
                const disabled = option.value === "side-by-side" && selectedCount > 2;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="tab"
                    aria-selected={view === option.value}
                    disabled={disabled}
                    title={
                      disabled
                        ? "Side-by-side compares exactly 2 profiles — uncheck one to use it"
                        : undefined
                    }
                    onClick={() => onViewChange(option.value)}
                    className={`min-h-[32px] flex-1 rounded-md px-2 py-1 text-xs font-medium disabled:cursor-not-allowed disabled:opacity-45 ${
                      view === option.value
                        ? "bg-brand-primary text-brand-primary-fg"
                        : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
