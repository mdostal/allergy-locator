"use client";

import { useMemo } from "react";
import { BaseSvgMap, CITY_POINTS } from "@/components/BaseSvgMap";
import { CityMarker } from "@/components/CityMarker";
import { HeatmapLayer } from "@/components/HeatmapLayer";
import { getComposite } from "@/lib/severity/composite";
import { getCountyComposite } from "@/lib/severity/county-composite";
import { COUNTY_POINTS } from "@/lib/geo/county-points";
import { compositeColor, NO_DATA_COLOR, HEATMAP_MARKER_FILL } from "@/lib/severity/palette";
import type { ModelSettings } from "@/lib/model-settings";

interface Props {
  sensitivities: Record<string, number>;
  onSelectCity: (cityId: string) => void;
  selectedCityId: string | null;
  month: number | null;
  settings: ModelSettings;
}

export function CompositeMap({ sensitivities, onSelectCity, selectedCityId, month, settings }: Props) {
  const { seasonStrength, combinationMethod, idwPower } = settings;
  const options = useMemo(() => ({ seasonStrength, combinationMethod }), [seasonStrength, combinationMethod]);

  const heatmapPoints = useMemo(() => {
    const cityPoints = CITY_POINTS.map((point) => {
      const composite = getComposite(sensitivities, point.city.id, month ?? undefined, options);
      return composite ? { x: point.x, y: point.y, value: composite.value } : null;
    }).filter((p): p is { x: number; y: number; value: number } => p !== null);

    const countyPoints = COUNTY_POINTS.map((point) => {
      const value = getCountyComposite(sensitivities, point, month ?? undefined, options);
      return value !== null ? { x: point.x, y: point.y, value } : null;
    }).filter((p): p is { x: number; y: number; value: number } => p !== null);

    return [...cityPoints, ...countyPoints];
  }, [sensitivities, month, options]);

  return (
    <BaseSvgMap
      ariaLabel="Your personalized allergy severity map"
      onSelectCity={onSelectCity}
      selectedCityId={selectedCityId}
      heatmap={<HeatmapLayer points={heatmapPoints} colorForValue={compositeColor} power={idwPower} />}
      renderMarker={(point, isSelected, activate) => {
        const composite = getComposite(sensitivities, point.city.id, month ?? undefined, options);
        return (
          <CityMarker
            point={point}
            isSelected={isSelected}
            fill={composite ? HEATMAP_MARKER_FILL : NO_DATA_COLOR}
            radius={isSelected ? 4.5 : 2.6}
            tooltip={composite ? `your score: ${composite.value}/100` : undefined}
            onActivate={activate}
          />
        );
      }}
    />
  );
}
