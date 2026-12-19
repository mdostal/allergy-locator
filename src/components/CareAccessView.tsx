"use client";

import { useState } from "react";
import { CareAccessMap } from "@/components/CareAccessMap";
import { GradientLegend } from "@/components/GradientLegend";
import { getCareAccess, CARE_ACCESS_LAYERS, type CareAccessLayer } from "@/lib/care-access/score";
import { compositeColor } from "@/lib/severity/palette";
import cities from "@data/cities.json";

const CITY_BY_ID = new Map(cities.map((c) => [c.id, c]));
const SORTED_CITIES = [...cities].sort((a, b) => a.city.localeCompare(b.city));

export function CareAccessView() {
  const [layer, setLayer] = useState<CareAccessLayer>("general");
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);

  const selectedCity = selectedCityId ? CITY_BY_ID.get(selectedCityId) : undefined;
  const selectedResult = selectedCityId ? getCareAccess(selectedCityId, layer) : null;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-xl font-bold tracking-tight text-text-primary sm:text-2xl">
          Care access
        </h1>
        <p className="text-xs text-text-muted">
          Nearest hospital and pediatric specialty access across 168 US cities
        </p>
      </div>
      <div className="flex flex-col gap-5 md:flex-row">
      {/* Map workspace first on mobile, right column on desktop */}
      <div className="order-1 flex min-w-0 flex-1 flex-col gap-3 md:order-2">
        <div className="flex flex-wrap items-end justify-between gap-3 rounded-xl border border-border-default bg-surface-card p-3 shadow-sm">
          <div className="min-w-[200px] flex-1 max-w-xs">
            <GradientLegend
              label="Specialist scarcity (0 = near, 100 = far)"
              colorForValue={compositeColor}
              badge="Colorblind-safe"
            />
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <label htmlFor="care-city-jump" className="shrink-0 text-xs font-medium text-text-muted">
              Jump to city
            </label>
            <select
              id="care-city-jump"
              value={selectedCityId ?? ""}
              onChange={(e) => setSelectedCityId(e.target.value || null)}
              className="min-h-[36px] min-w-0 max-w-full rounded-lg border border-border-default bg-surface-card px-2.5 py-1.5 text-xs font-medium text-text-primary"
            >
              <option value="">Select a city…</option>
              {SORTED_CITIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.city} ({c.state})
                </option>
              ))}
            </select>
          </div>
        </div>

        <CareAccessMap layer={layer} onSelectCity={setSelectedCityId} selectedCityId={selectedCityId} />

        {selectedCity ? (
          <div className="ui-surface-enter rounded-xl border border-border-default bg-surface-card p-4 text-sm shadow-sm">
            <p className="text-base font-semibold text-text-primary">
              {selectedCity.city}, {selectedCity.state}
            </p>
            {selectedResult ? (
              <div className="mt-2 grid gap-1.5 text-xs text-text-secondary sm:grid-cols-3">
                <p>
                  <span className="font-medium text-text-primary">Nearest facility:</span>{" "}
                  {selectedResult.nearestFacility}
                </p>
                <p>
                  <span className="font-medium text-text-primary">Location:</span>{" "}
                  {selectedResult.facilityCity}
                </p>
                <p className="tabular-nums">
                  <span className="font-medium text-text-primary">Est. drive time:</span> ~
                  {Math.round(selectedResult.driveMinutes)} min ({selectedResult.tier})
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-text-muted">No data for this layer.</p>
            )}
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-border-default bg-surface-card p-3.5 text-xs text-text-muted">
            Click any city marker (or choose one above) to inspect nearest facility and estimated
            drive time.
          </div>
        )}
      </div>

      {/* Controls sidebar */}
      <div className="order-2 flex flex-col gap-4 md:order-1 md:w-72 md:shrink-0">
        <div
          role="radiogroup"
          aria-label="Care access layer"
          className="flex flex-col gap-1 rounded-xl border border-border-default bg-surface-card p-2 shadow-sm"
        >
          {CARE_ACCESS_LAYERS.map((option) => (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={layer === option.id}
              onClick={() => setLayer(option.id)}
              className={`ui-press min-h-[40px] rounded-lg px-3 py-2 text-left text-sm font-medium ${
                layer === option.id
                  ? "bg-brand-primary text-brand-primary-fg"
                  : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <p className="rounded-xl border border-border-default bg-surface-card p-3.5 text-xs leading-relaxed text-text-muted">
          Estimated drive time to the nearest facility, straight-line distance only (not real
          routing) — see{" "}
          <a
            href="https://github.com/mdostal/allergy-locator/blob/main/data/care-access-methodology.md"
            className="font-medium text-text-link hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            methodology
          </a>
          .
        </p>
      </div>
      </div>
    </div>
  );
}
