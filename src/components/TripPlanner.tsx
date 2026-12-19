"use client";

import { useMemo, useState } from "react";
import cities from "@data/cities.json";
import { getComposite } from "@/lib/severity/composite";
import { hasDailyCurve } from "@/lib/severity/daily-curves";
import type { ModelSettings } from "@/lib/model-settings";
import { MONTH_NAMES } from "@/lib/severity/season";

interface Props {
  sensitivities: Record<string, number>;
  settings: ModelSettings;
}

const CITIES_BY_STATE = (() => {
  const grouped = new Map<string, typeof cities>();
  for (const city of [...cities].sort((a, b) => a.city.localeCompare(b.city))) {
    const list = grouped.get(city.state) ?? [];
    list.push(city);
    grouped.set(city.state, list);
  }
  return [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b));
})();

const MAX_TRIP_DAYS = 60;

interface DateParts {
  month: number;
  day: number;
}

function parseIsoDate(iso: string): DateParts | null {
  const match = /^\d{4}-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return null;
  return { month: Number(match[1]), day: Number(match[2]) };
}

function addDays({ month, day }: DateParts, amount: number): DateParts {
  const d = new Date(2024, month - 1, day);
  d.setDate(d.getDate() + amount);
  return { month: d.getMonth() + 1, day: d.getDate() };
}

function isSameDate(a: DateParts, b: DateParts): boolean {
  return a.month === b.month && a.day === b.day;
}

function formatDate({ month, day }: DateParts): string {
  return `${MONTH_NAMES[month - 1].slice(0, 3)} ${day}`;
}

interface ForecastDay extends DateParts {
  value: number | null;
}

export function TripPlanner({ sensitivities, settings }: Props) {
  const [cityId, setCityId] = useState(cities[0].id);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const hasSensitivities = Object.values(sensitivities).some((v) => v > 0);
  const city = cities.find((c) => c.id === cityId);
  const cityHasDailyCurve = hasDailyCurve(cityId);

  const forecast = useMemo<ForecastDay[] | null>(() => {
    const start = parseIsoDate(startDate);
    const end = parseIsoDate(endDate);
    if (!start || !end || !hasSensitivities) return null;

    const days: DateParts[] = [];
    let current = start;
    for (let i = 0; i <= MAX_TRIP_DAYS; i++) {
      days.push(current);
      if (isSameDate(current, end)) break;
      if (i === MAX_TRIP_DAYS) return null;
      current = addDays(current, 1);
    }

    return days.map(({ month, day }) => {
      const composite = getComposite(sensitivities, cityId, month, {
        day,
        seasonStrength: settings.seasonStrength,
        combinationMethod: settings.combinationMethod,
      });
      return { month, day, value: composite?.value ?? null };
    });
  }, [cityId, startDate, endDate, sensitivities, settings, hasSensitivities]);

  const numericDays = forecast?.filter((d): d is ForecastDay & { value: number } => d.value !== null) ?? [];
  const average =
    numericDays.length > 0
      ? Math.round(numericDays.reduce((sum, d) => sum + d.value, 0) / numericDays.length)
      : null;
  const best = numericDays.length > 0 ? numericDays.reduce((a, b) => (b.value < a.value ? b : a)) : null;
  const worst = numericDays.length > 0 ? numericDays.reduce((a, b) => (b.value > a.value ? b : a)) : null;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border-default bg-surface-card p-4 text-sm shadow-sm">
      <div>
        <h3 className="font-semibold text-text-primary">Trip planner</h3>
        <p className="mt-1 text-xs text-text-muted">
          Pick a destination and dates to see your day-by-day climatological allergy forecast.
        </p>
      </div>

      <label className="flex flex-col gap-1 text-xs">
        <span className="font-medium text-text-secondary">Destination</span>
        <select
          value={cityId}
          onChange={(e) => setCityId(e.target.value)}
          className="min-h-[38px] w-full rounded-lg border border-border-default bg-surface-canvas px-2.5 py-1.5 text-sm text-text-primary"
        >
          {CITIES_BY_STATE.map(([state, list]) => (
            <optgroup key={state} label={state}>
              {list.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.city}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </label>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <label className="flex min-w-0 flex-col gap-1 text-xs">
          <span className="font-medium text-text-secondary">Departure</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="min-h-[38px] w-full min-w-0 rounded-lg border border-border-default bg-surface-canvas px-2.5 py-1.5 text-sm text-text-primary"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1 text-xs">
          <span className="font-medium text-text-secondary">Return</span>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="min-h-[38px] w-full min-w-0 rounded-lg border border-border-default bg-surface-canvas px-2.5 py-1.5 text-sm text-text-primary"
          />
        </label>
      </div>

      <p className="text-xs text-text-muted">
        {cityHasDailyCurve
          ? "Real day-by-day NOAA climate-normal data for this city."
          : "No day-level station match for this city — using the coarser monthly model."}{" "}
        A climatological forecast (typical year), not a specific year&rsquo;s weather.
      </p>

      {!hasSensitivities && (
        <p className="text-xs text-text-muted">Set a nonzero sensitivity above to forecast a trip.</p>
      )}

      {hasSensitivities && (!startDate || !endDate) && (
        <p className="text-xs text-text-muted">Pick a departure and return date.</p>
      )}

      {hasSensitivities && startDate && endDate && !forecast && (
        <p className="text-xs text-text-muted">
          That range looks off, or is longer than {MAX_TRIP_DAYS} days — try a shorter trip.
        </p>
      )}

      {forecast && best && worst && average !== null && city && (
        <div className="flex flex-col gap-2">
          <p className="text-text-primary">
            <span className="font-semibold">{city.city}, {city.state}</span>: average score{" "}
            <span className="font-mono font-semibold tabular-nums">{average}/100</span> over your trip.
          </p>
          <p className="text-xs text-text-secondary">
            Best day: {formatDate(best)} ({best.value}/100) &middot; Worst day: {formatDate(worst)} (
            {worst.value}/100)
          </p>
          <div className="max-h-44 overflow-y-auto rounded-lg border border-border-default">
            <table className="w-full text-left text-xs">
              <tbody>
                {forecast.map((d) => (
                  <tr key={`${d.month}-${d.day}`} className="border-t border-border-subtle first:border-t-0">
                    <td className="px-2.5 py-1.5 text-text-secondary">{formatDate(d)}</td>
                    <td className="px-2.5 py-1.5 font-mono tabular-nums text-text-primary">
                      {d.value !== null ? `${d.value}/100` : "no data"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
