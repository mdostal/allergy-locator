"use client";

import cities from "@data/cities.json";
import { getAllergen } from "@/lib/allergens/registry";
import { getSeverity } from "@/lib/severity/score";
import { getComposite } from "@/lib/severity/composite";
import type { ModelSettings } from "@/lib/model-settings";

interface Props {
  cityId: string | null;
  mode: "overlay" | "composite";
  activeAllergenIds: string[];
  sensitivities: Record<string, number>;
  month: number | null;
  settings: ModelSettings;
}

const COMPONENT_LABELS: Record<string, string> = {
  base_season_climate: "Season length × climate",
  turf_boost: "Irrigated/planted turf",
  arid_weed: "Arid-Southwest weed + dust",
  elevation_discount: "Elevation (dry-high discount)",
  coastal_nudge: "Coastal moderation",
};

export function StateDetailPanel({ cityId, mode, activeAllergenIds, sensitivities, month, settings }: Props) {
  const { seasonStrength, combinationMethod } = settings;
  if (!cityId) {
    return (
      <div className="rounded-xl border border-dashed border-border-default bg-surface-card p-4 text-sm text-text-muted">
        Click any city on the map (or use Jump to city) to inspect its allergen score and climate
        drivers.
      </div>
    );
  }

  const city = cities.find((c) => c.id === cityId);
  if (!city) return null;

  if (mode === "composite") {
    const composite = getComposite(sensitivities, cityId, month ?? undefined, { seasonStrength, combinationMethod });
    return (
      <div className="ui-surface-enter rounded-xl border border-border-default bg-surface-card p-4 text-sm shadow-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-base font-semibold text-text-primary">
            {city.city}, {city.state}
          </h3>
          {composite && (
            <p className="font-mono text-base font-semibold tabular-nums text-text-primary">
              Your score: {composite.value}/100
            </p>
          )}
        </div>
        {!composite && (
          <p className="mt-2 text-text-muted">
            Set at least one sensitivity slider above zero to see your personalized score.
          </p>
        )}
        {composite && (
          <div className="mt-2 space-y-2">
            <p className="text-xs text-text-muted">
              Weighted by your sensitivity sliders. Never zero for a &ldquo;cure&rdquo;
              — places only tax you more or less.
            </p>
            <ul className="mt-2 grid gap-1 text-xs text-text-secondary sm:grid-cols-2">
              {composite.contributions.map((c) => {
                const allergen = getAllergen(c.allergenId);
                return (
                  <li
                    key={c.allergenId}
                    className="rounded-md bg-surface-subtle px-2.5 py-1.5 tabular-nums"
                  >
                    <span className="font-medium text-text-primary">
                      {allergen?.label ?? c.allergenId}
                    </span>
                    : severity {c.severity}, your sensitivity {c.sensitivity}
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="ui-surface-enter rounded-xl border border-border-default bg-surface-card p-4 text-sm shadow-sm">
      <h3 className="text-base font-semibold text-text-primary">
        {city.city}, {city.state}
      </h3>
      {activeAllergenIds.length === 0 && (
        <p className="mt-2 text-text-muted">
          Toggle an allergen to see its severity here.
        </p>
      )}
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {activeAllergenIds.map((allergenId) => {
          const allergen = getAllergen(allergenId);
          const severity = getSeverity(allergenId, cityId, month ?? undefined, seasonStrength);
          if (!allergen) return null;

          return (
            <div key={allergenId} className="rounded-lg bg-surface-subtle/70 p-3">
              {!severity && (
                <p className="text-text-muted">
                  No {allergen.label.toLowerCase()} data for this city.
                </p>
              )}
              {severity && (
                <div className="space-y-1.5">
                  <p className="text-text-primary">
                    <span className="font-semibold">{allergen.label}</span>:{" "}
                    <span className="font-mono font-medium tabular-nums">
                      {severity.tier} ({severity.value}/100)
                    </span>
                    {severity.confidence === "modeled" && (
                      <span className="ml-1.5 text-xs text-text-muted">
                        — modeled, not fit to anyone&apos;s reactions
                      </span>
                    )}
                    {severity.confidence === "personal-fit" && (
                      <span className="ml-1.5 text-xs text-text-muted">
                        — fit to one person&apos;s reactions, not medical advice
                      </span>
                    )}
                  </p>
                  <p className="text-xs italic text-text-secondary">
                    {severity.why}
                  </p>
                  {severity.components && (
                    <ul className="space-y-0.5 pt-1 text-xs tabular-nums text-text-muted">
                      {Object.entries(severity.components).map(([key, value]) => (
                        <li key={key}>
                          {COMPONENT_LABELS[key] ?? key}: {value > 0 ? "+" : ""}
                          {value}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
