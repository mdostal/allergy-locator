interface Props {
  label: string;
  colorForValue: (value: number) => string;
  /** Optional subtitle badge (e.g. "Colorblind-safe") */
  badge?: string;
}

const STOPS = [0, 20, 40, 60, 80, 100];

/** Readable-at-a-glance severity legend with numeric scale ticks (0-100),
 * semantic tier labels, and WCAG AA contrast in both light and dark modes. */
export function GradientLegend({ label, colorForValue, badge }: Props) {
  const gradient = `linear-gradient(to right, ${STOPS.map((v) => colorForValue(v)).join(", ")})`;

  return (
    <div className="flex min-w-0 flex-col gap-1">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-text-primary">{label}</span>
        {badge && (
          <span className="shrink-0 rounded-full bg-surface-subtle px-2 py-0.5 text-xs font-medium text-text-secondary">
            {badge}
          </span>
        )}
      </div>
      <div
        className="h-3 w-full rounded-full border border-border-default shadow-inner"
        style={{ background: gradient }}
        aria-hidden="true"
      />
      <div className="flex justify-between font-mono text-xs tabular-nums text-text-muted">
        <span>0 Low</span>
        <span>50 Mod</span>
        <span>100 High</span>
      </div>
    </div>
  );
}
