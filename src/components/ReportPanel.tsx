"use client";

import { useState } from "react";
import { generateReport, type Report } from "@/lib/reports/generate";
import { MONTH_NAMES } from "@/lib/severity/season";

interface Props {
  sensitivities: Record<string, number>;
}

export function ReportPanel({ sensitivities }: Props) {
  const [report, setReport] = useState<Report | null>(null);
  const [showFullRanking, setShowFullRanking] = useState(false);
  const hasSensitivities = Object.values(sensitivities).some((v) => v > 0);

  return (
    <div className="rounded-xl border border-border-default bg-surface-card p-4 text-sm shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-text-primary">Report</h3>
        <button
          type="button"
          disabled={!hasSensitivities}
          onClick={() => setReport(generateReport(sensitivities))}
          className="min-h-[34px] rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-medium text-brand-primary-fg hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:opacity-45"
        >
          Generate report
        </button>
      </div>

      {!hasSensitivities && (
        <p className="mt-2 text-xs text-text-muted">
          Set a nonzero sensitivity above, then generate a report.
        </p>
      )}

      {hasSensitivities && !report && (
        <p className="mt-2 text-xs text-text-muted">
          Computed across all 168 cities &times; 12 months for your current sliders.
        </p>
      )}

      {report && (
        <div className="mt-3 space-y-4">
          <div className="rounded-lg bg-surface-subtle p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Best time + place
            </p>
            <p className="mt-1 text-text-primary">
              {report.bestTimePlace.city}, {report.bestTimePlace.state} in{" "}
              {MONTH_NAMES[report.bestTimePlace.month - 1]} — score{" "}
              <span className="font-mono font-semibold tabular-nums">{report.bestTimePlace.value}/100</span>
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Avoid entirely (no good season for you there)
            </p>
            <ul className="mt-1.5 space-y-1 text-xs text-text-primary">
              {report.worstAvoid.map((c) => (
                <li key={c.cityId}>
                  {c.city}, {c.state} — best case still{" "}
                  <span className="font-mono tabular-nums">{c.floor}/100</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Notable seasonal windows
            </p>
            <ul className="mt-1.5 space-y-1 text-xs text-text-primary">
              {report.seasonalWindows.map((w) => (
                <li key={w.cityId}>
                  <span className="font-semibold">
                    {w.city}, {w.state}
                  </span>{" "}
                  (avg {w.average}/100)
                  {w.lowWindow && <> — easy: {w.lowWindow}</>}
                  {w.highWindow && <>, rough: {w.highWindow}</>}
                  {!w.lowWindow && !w.highWindow && <> — steady year-round</>}
                </li>
              ))}
            </ul>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowFullRanking((v) => !v)}
              className="text-xs font-semibold uppercase tracking-wide text-text-link hover:underline"
            >
              {showFullRanking ? "Hide" : "Show"} full ranking (all {report.fullRanking.length} cities)
            </button>

            {showFullRanking && (
              <div className="mt-2 max-h-64 overflow-y-auto rounded-lg border border-border-default">
                <table className="w-full table-fixed text-left text-xs">
                  <thead className="sticky top-0 bg-surface-subtle">
                    <tr className="text-text-secondary">
                      <th className="w-8 px-2 py-1.5 font-medium">#</th>
                      <th className="px-2 py-1.5 font-medium">City</th>
                      <th className="w-12 px-2 py-1.5 font-medium">Avg</th>
                      <th className="w-20 px-2 py-1.5 font-medium">Range</th>
                    </tr>
                  </thead>
                  <tbody>
                    {report.fullRanking.map((c, i) => (
                      <tr key={c.cityId} className="border-t border-border-subtle">
                        <td className="px-2 py-1.5 font-mono tabular-nums text-text-muted">{i + 1}</td>
                        <td className="truncate px-2 py-1.5 text-text-primary">
                          {c.city}, {c.state}
                        </td>
                        <td className="px-2 py-1.5 font-mono tabular-nums text-text-primary">{c.average}</td>
                        <td className="whitespace-nowrap px-2 py-1.5 font-mono tabular-nums text-text-secondary">
                          {c.best.value}–{c.worst.value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <p className="text-xs italic text-text-muted">
            Not medical advice — modeled from open climate/vegetation data, not ground-truth-fit
            for every allergen. One input among many, same as the map above.
          </p>
        </div>
      )}
    </div>
  );
}
