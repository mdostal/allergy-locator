"use client";

import { useMemo, useState } from "react";
import { getAllergen } from "@/lib/allergens/registry";
import type { PanelSnapshot } from "@/lib/panel-history";

interface Props {
  history: PanelSnapshot[];
}

const CHART_WIDTH = 400;
const CHART_HEIGHT = 140;
const PADDING = { top: 10, right: 10, bottom: 24, left: 10 };

type View = "chart" | "table";
const VIEWS: Array<{ value: View; label: string }> = [
  { value: "chart", label: "Chart" },
  { value: "table", label: "Full history" },
];

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function formatFullDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function AllergyHistoryChart({ history }: Props) {
  const [view, setView] = useState<View>("chart");

  const { chartAllergenIds, allAllergenIds, points } = useMemo(() => {
    const chartIds = new Set<string>();
    const allIds = new Set<string>();
    for (const snapshot of history) {
      for (const [id, value] of Object.entries(snapshot.sensitivities)) {
        allIds.add(id);
        if (value > 0) chartIds.add(id);
      }
    }

    const innerWidth = CHART_WIDTH - PADDING.left - PADDING.right;
    const innerHeight = CHART_HEIGHT - PADDING.top - PADDING.bottom;
    const xStep = history.length > 1 ? innerWidth / (history.length - 1) : 0;

    const computedPoints = history.map((snapshot, i) => ({
      x: PADDING.left + i * xStep,
      date: snapshot.date,
      values: snapshot.sensitivities,
    }));

    return {
      chartAllergenIds: [...chartIds],
      allAllergenIds: [...allIds],
      points: computedPoints.map((p) => ({
        ...p,
        yFor: (id: string) => PADDING.top + innerHeight * (1 - (p.values[id] ?? 0) / 100),
      })),
    };
  }, [history]);

  if (history.length < 2 || allAllergenIds.length === 0) return null;

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border border-border-default bg-surface-card p-4 text-sm shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-text-primary">Your allergies over time</h3>
        <div
          role="tablist"
          aria-label="History view"
          className="flex gap-1 rounded-lg border border-border-default bg-surface-canvas p-0.5"
        >
          {VIEWS.map((option) => (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={view === option.value}
              onClick={() => setView(option.value)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                view === option.value
                  ? "bg-brand-primary text-brand-primary-fg"
                  : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <p className="text-xs text-text-muted">
        From your {history.length} uploaded test{history.length === 1 ? "" : "s"}.
      </p>

      {view === "chart" ? (
        chartAllergenIds.length === 0 ? (
          <p className="text-xs text-text-muted">
            Every recorded value is 0 so far — nothing to trend yet. See the Full history tab for
            everything recorded.
          </p>
        ) : (
          <>
            <svg
              viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
              role="img"
              aria-label="Your allergy sensitivities over time, one line per allergen"
              className="w-full"
            >
              {chartAllergenIds.map((id) => {
                const allergen = getAllergen(id);
                if (!allergen) return null;
                const linePoints = points.map((p) => `${p.x.toFixed(1)},${p.yFor(id).toFixed(1)}`).join(" ");
                return (
                  <g key={id}>
                    <polyline points={linePoints} fill="none" stroke={allergen.color} strokeWidth={2} />
                    {points.map((p, i) => (
                      <circle key={i} cx={p.x} cy={p.yFor(id)} r={2.5} fill={allergen.color}>
                        <title>
                          {allergen.label} on {formatDate(p.date)}: {p.values[id] ?? 0}/100
                        </title>
                      </circle>
                    ))}
                  </g>
                );
              })}
              {points.map((p, i) => (
                <text
                  key={i}
                  x={p.x}
                  y={CHART_HEIGHT - 6}
                  textAnchor="middle"
                  fill="var(--text-muted)"
                  className="text-[9px]"
                >
                  {formatDate(p.date)}
                </text>
              ))}
            </svg>

            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {chartAllergenIds.map((id) => {
                const allergen = getAllergen(id);
                if (!allergen) return null;
                return (
                  <span key={id} className="flex items-center gap-1 text-xs text-text-secondary">
                    <span
                      className="inline-block h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: allergen.color }}
                      aria-hidden="true"
                    />
                    {allergen.label}
                  </span>
                );
              })}
            </div>
          </>
        )
      ) : (
        <div className="max-h-56 overflow-auto rounded-lg border border-border-default">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-surface-subtle">
              <tr className="text-text-secondary">
                <th className="px-2 py-1.5 font-medium">Date</th>
                {allAllergenIds.map((id) => (
                  <th key={id} className="whitespace-nowrap px-2 py-1.5 font-medium">
                    {getAllergen(id)?.label ?? id}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.map((snapshot, i) => (
                <tr key={i} className="border-t border-border-subtle">
                  <td className="whitespace-nowrap px-2 py-1.5 text-text-primary">
                    {formatFullDate(snapshot.date)}
                  </td>
                  {allAllergenIds.map((id) => (
                    <td key={id} className="px-2 py-1.5 font-mono tabular-nums text-text-primary">
                      {snapshot.sensitivities[id] !== undefined ? snapshot.sensitivities[id] : "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
