"use client";

import { memo } from "react";
import type { CityPoint } from "@/components/BaseSvgMap";

interface Props {
  point: CityPoint;
  isSelected: boolean;
  fill: string;
  radius?: number;
  tooltip?: string;
  onActivate: () => void;
}

export const CityMarker = memo(function CityMarker({
  point,
  isSelected,
  fill,
  radius,
  tooltip,
  onActivate,
}: Props) {
  const r = radius ?? (isSelected ? 5 : 3.2);
  const label = `${point.city.city}, ${point.city.state}${tooltip ? ` — ${tooltip}` : ""}`;

  function handleKeyDown(e: React.KeyboardEvent<SVGGElement>) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onActivate();
    }
  }

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-pressed={isSelected}
      onClick={onActivate}
      onKeyDown={handleKeyDown}
      className="cursor-pointer outline-none"
    >
      <title>{label}</title>
      {/* Generous invisible hit area for mobile touch and fast pointer targeting */}
      <circle cx={point.x} cy={point.y} r={4.2} fill="transparent" />
      {isSelected && (
        <circle
          cx={point.x}
          cy={point.y}
          r={r + 4}
          fill="none"
          stroke="var(--brand-primary)"
          strokeWidth={2}
          opacity={0.92}
        />
      )}
      <circle
        cx={point.x}
        cy={point.y}
        r={r}
        fill={fill}
        stroke={isSelected ? "#FFFFFF" : "rgba(19, 32, 24, 0.72)"}
        strokeWidth={isSelected ? 1.8 : 0.75}
      />
    </g>
  );
});
