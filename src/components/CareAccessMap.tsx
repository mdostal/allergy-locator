"use client";

import { useMemo } from "react";
import { BaseSvgMap, CITY_POINTS } from "@/components/BaseSvgMap";
import { CityMarker } from "@/components/CityMarker";
import { HeatmapLayer } from "@/components/HeatmapLayer";
import { getCareAccess, type CareAccessLayer } from "@/lib/care-access/score";
import { compositeColor, NO_DATA_COLOR, HEATMAP_MARKER_FILL } from "@/lib/severity/palette";

interface Props {
  layer: CareAccessLayer;
  onSelectCity: (cityId: string) => void;
  selectedCityId: string | null;
}

export function CareAccessMap({ layer, onSelectCity, selectedCityId }: Props) {
  const heatmapPoints = useMemo(() => {
    return CITY_POINTS.map((point) => {
      const result = getCareAccess(point.city.id, layer);
      return result ? { x: point.x, y: point.y, value: result.value } : null;
    }).filter((p): p is { x: number; y: number; value: number } => p !== null);
  }, [layer]);

  return (
    <BaseSvgMap
      ariaLabel="Care access map"
      onSelectCity={onSelectCity}
      selectedCityId={selectedCityId}
      heatmap={<HeatmapLayer points={heatmapPoints} colorForValue={compositeColor} />}
      renderMarker={(point, isSelected, activate) => {
        const result = getCareAccess(point.city.id, layer);
        const tooltip = result
          ? `${result.nearestFacility} (${result.facilityCity}) — ~${Math.round(result.driveMinutes)} min`
          : undefined;
        return (
          <CityMarker
            point={point}
            isSelected={isSelected}
            fill={result ? HEATMAP_MARKER_FILL : NO_DATA_COLOR}
            radius={isSelected ? 4.5 : 2.6}
            tooltip={tooltip}
            onActivate={activate}
          />
        );
      }}
    />
  );
}
