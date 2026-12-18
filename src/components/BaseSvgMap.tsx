"use client";

import { memo, type ReactNode } from "react";
import statePaths from "@data/us_state_paths.json";
import cities from "@data/cities.json";
import { projectLatLon } from "@/lib/geo/projection";
import { dodgePoints } from "@/lib/geo/dodge";

const { viewBox, paths } = statePaths as {
  viewBox: string;
  paths: Record<string, string>;
};

export const CITY_POINTS = cities
  .map((city) => {
    const xy = projectLatLon(city.lat, city.lon);
    if (!xy) return null;
    return { city, x: xy[0], y: xy[1] };
  })
  .filter((p): p is { city: (typeof cities)[number]; x: number; y: number } => p !== null);

export type CityPoint = (typeof CITY_POINTS)[number];

const MIN_MARKER_SEPARATION = 6;
const MARKER_POINTS = dodgePoints(CITY_POINTS, MIN_MARKER_SEPARATION);

const StateOutlines = memo(function StateOutlines() {
  return (
    <g
      fill="none"
      stroke="currentColor"
      strokeWidth={0.8}
      className="text-border-strong dark:text-border-strong"
    >
      {Object.entries(paths).map(([code, d]) => (
        <path key={code} d={d} />
      ))}
    </g>
  );
});

interface Props {
  ariaLabel: string;
  renderMarker: (point: CityPoint, isSelected: boolean, activate: () => void) => ReactNode;
  onSelectCity: (cityId: string) => void;
  selectedCityId: string | null;
  heatmap?: ReactNode;
  overlay?: ReactNode;
}

/** Shared US map surface: memoized state outlines, clipped heatmap layers, and
 * 168 dodged, keyboard-accessible city markers. */
export function BaseSvgMap({
  ariaLabel,
  renderMarker,
  onSelectCity,
  selectedCityId,
  heatmap,
  overlay,
}: Props) {
  return (
    <div className="relative overflow-hidden rounded-xl border border-border-default bg-surface-card shadow-sm">
      {heatmap}
      <svg viewBox={viewBox} role="img" aria-label={ariaLabel} className="relative block h-auto w-full">
        <StateOutlines />
        <g>
          {MARKER_POINTS.map((point) => {
            const isSelected = selectedCityId === point.city.id;
            const activate = () => onSelectCity(point.city.id);
            return (
              <g key={point.city.id} onClick={activate} className="cursor-pointer">
                {renderMarker(point, isSelected, activate)}
              </g>
            );
          })}
        </g>
      </svg>
      {overlay}
    </div>
  );
}
