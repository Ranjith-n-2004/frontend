import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import { Compass } from 'lucide-react';
import { THEME_COLORS } from '../../theme/tokens';
import { AisRecord, RoutePlanOption } from '../../types/fleet';

interface MaritimeMapProps {
  routes?: RoutePlanOption[];
  selectedRouteId?: string | null;
  aisPositions?: AisRecord[];
  emptyMessage?: string;
  heightClass?: string;
}

export const MaritimeMap: React.FC<MaritimeMapProps> = ({
  routes = [],
  selectedRouteId = null,
  aisPositions = [],
  emptyMessage = 'No route geometry or AIS coordinates loaded from the backend service.',
  heightClass = 'h-[420px]',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    try {
      const map = L.map(containerRef.current, {
        center: [20, 0],
        zoom: 2,
        minZoom: 2,
        attributionControl: true,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;
    } catch {
      // Headless / test environments without full DOM layout
    }

    return () => {
      if (mapRef.current) {
        try {
          mapRef.current.remove();
        } catch {
          // ignore cleanup issues in test environments
        }
        mapRef.current = null;
        layerGroupRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const boundsPoints: L.LatLngExpression[] = [];

    routes.forEach((route) => {
      const isSelected = selectedRouteId ? route.id === selectedRouteId : route.isPrimary;
      route.segments.forEach((seg) => {
        if (seg.coordinates.length >= 2) {
          L.polyline(seg.coordinates, {
            color: isSelected ? THEME_COLORS.brand.oceanTeal : THEME_COLORS.semantic.neutral,
            weight: isSelected ? 4 : 2,
            dashArray: isSelected ? undefined : '6, 6',
          }).addTo(group);
          seg.coordinates.forEach((pt) => boundsPoints.push(pt));
        }
      });
    });

    aisPositions.forEach((record) => {
      if (Number.isFinite(record.latitude) && Number.isFinite(record.longitude)) {
        const marker = L.circleMarker([record.latitude, record.longitude], {
          radius: 6,
          color: THEME_COLORS.brand.oceanNavy,
          fillColor: THEME_COLORS.brand.oceanBlue,
          fillOpacity: 0.9,
          weight: 2,
        }).bindPopup(
          `${record.vesselName} (MMSI: ${record.mmsi})<br/>SOG: ${record.speedOverGroundKnots} kn`,
        );
        marker.addTo(group);
        boundsPoints.push([record.latitude, record.longitude]);
      }
    });

    if (boundsPoints.length > 0) {
      try {
        map.fitBounds(L.latLngBounds(boundsPoints), { padding: [32, 32] });
      } catch {
        // ignore invalid bounds in headless environment
      }
    }
  }, [routes, selectedRouteId, aisPositions]);

  const hasMapData =
    routes.some((r) => r.segments.some((s) => s.coordinates.length > 0)) ||
    aisPositions.length > 0;

  return (
    <div
      className={`relative w-full ${heightClass} rounded-lg overflow-hidden border border-[var(--border-color)] bg-[var(--bg-elevated)]`}
    >
      <div ref={containerRef} className="w-full h-full" aria-label="Maritime route and position map" />
      {!hasMapData && (
        <div className="pointer-events-none absolute inset-0 z-[400] flex items-center justify-center p-6 bg-[#102A43]/20 backdrop-blur-[1px]">
          <div className="max-w-md bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg p-5 text-center shadow-sm">
            <div className="w-9 h-9 rounded-md bg-[var(--bg-info)] flex items-center justify-center mx-auto mb-2.5">
              <Compass className="w-5 h-5 text-[#18A999]" aria-hidden="true" />
            </div>
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Map Ready for Backend Data
            </p>
            <p className="text-[13px] text-[var(--text-secondary)] mt-1 leading-relaxed">
              {emptyMessage}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
