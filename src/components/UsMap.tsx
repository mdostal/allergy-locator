"use client";

import { useMemo, type ReactNode } from "react";
import { BaseSvgMap, CITY_POINTS } from "@/components/BaseSvgMap";
import { CityMarker } from "@/components/CityMarker";
import { HeatmapLayer } from "@/components/HeatmapLayer";
import { getAllergen, type AllergenDef } from "@/lib/allergens/registry";
import { getSeverity } from "@/lib/severity/score";
import { seasonMultiplier } from "@/lib/severity/season";
import { COUNTY_POINTS } from "@/lib/geo/county-points";
import {
  getIntensityColorizer,
  NO_DATA_COLOR,
  HEATMAP_MARKER_FILL,
} from "@/lib/severity/palette";
import type { ModelSettings } from "@/lib/model-settings";

interface Props {
  active: Set<string>;
  onSelectCity: (cityId: string) => void;
  selectedCityId: string | null;
  month: number | null;
  settings: ModelSettings;
  overlay?: ReactNode;
}

interface AllergenLayer {
  allergen: AllergenDef;
  points: Array<{ x: number; y: number; value: number }>;
  colorForValue: (value: number) => string;
}

export function UsMap({ active, onSelectCity, selectedCityId, month, settings, overlay }: Props) {
  const { seasonStrength, idwPower, layerOpacity } = settings;

  const layers = useMemo<AllergenLayer[]>(() => {
    return Array.from(active)
      .map((allergenId): AllergenLayer | null => {
        const allergen = getAllergen(allergenId);
        if (!allergen) return null;

        const cityPoints = CITY_POINTS.map((point) => {
          const severity = getSeverity(allergenId, point.city.id, month ?? undefined, seasonStrength);
          return severity ? { x: point.x, y: point.y, value: severity.value } : null;
        }).filter((p): p is { x: number; y: number; value: number } => p !== null);

        const countyPoints = COUNTY_POINTS.map((point) => {
          const raw = point.scores[allergenId];
          if (raw === undefined) return null;
          const value = month
            ? Math.round(raw * seasonMultiplier(allergenId, allergen.category, point.koppen, month, seasonStrength))
            : raw;
          return { x: point.x, y: point.y, value };
        }).filter((p): p is { x: number; y: number; value: number } => p !== null);

        return {
          allergen,
          points: [...cityPoints, ...countyPoints],
          colorForValue: getIntensityColorizer(allergen.color),
        };
      })
      .filter((l): l is AllergenLayer => l !== null);
  }, [active, month, seasonStrength]);

  return (
    <BaseSvgMap
      ariaLabel="US allergen severity map"
      onSelectCity={onSelectCity}
      selectedCityId={selectedCityId}
      overlay={overlay}
      heatmap={
        layers.length > 0 ? (
          <>
            {layers.map(({ allergen, points, colorForValue }) => (
              <HeatmapLayer
                key={allergen.id}
                points={points}
                colorForValue={colorForValue}
                opacity={layers.length <= 1 ? 1 : layerOpacity}
                power={idwPower}
              />
            ))}
          </>
        ) : undefined
      }
      renderMarker={(point, isSelected, activate) => {
        if (layers.length === 0) {
          return (
            <CityMarker
              point={point}
              isSelected={isSelected}
              fill={NO_DATA_COLOR}
              onActivate={activate}
            />
          );
        }

        const tooltip =
          layers.length === 1
            ? (() => {
                const severity = getSeverity(
                  layers[0].allergen.id,
                  point.city.id,
                  month ?? undefined,
                  seasonStrength,
                );
                return severity ? `${severity.tier} (${severity.value})` : undefined;
              })()
            : `${layers.length} allergens active`;

        return (
          <CityMarker
            point={point}
            isSelected={isSelected}
            fill={HEATMAP_MARKER_FILL}
            radius={isSelected ? 4.5 : 2.6}
            tooltip={tooltip}
            onActivate={activate}
          />
        );
      }}
    />
  );
}
