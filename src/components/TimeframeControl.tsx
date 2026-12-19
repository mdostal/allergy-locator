"use client";

export const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

interface Props {
  month: number | null;
  onChange: (month: number | null) => void;
}

export function TimeframeControl({ month, onChange }: Props) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <label htmlFor="timeframe-select" className="shrink-0 text-xs font-medium text-text-muted">
        Timeframe
      </label>
      <select
        id="timeframe-select"
        value={month ?? "annual"}
        onChange={(e) => onChange(e.target.value === "annual" ? null : Number(e.target.value))}
        className="min-h-[36px] min-w-0 max-w-full rounded-lg border border-border-default bg-surface-card px-2.5 py-1.5 text-xs font-medium text-text-primary hover:border-border-strong sm:text-sm"
      >
        <option value="annual">Annual (peak season)</option>
        {MONTH_NAMES.map((name, i) => (
          <option key={name} value={i + 1}>
            {name}
          </option>
        ))}
      </select>
    </div>
  );
}
