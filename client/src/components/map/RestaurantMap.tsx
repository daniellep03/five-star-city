import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import type { Coordinates, Restaurant } from '@five-star-city/shared';
import { MapMarkerPopup } from './MapMarkerPopup';
import 'leaflet/dist/leaflet.css';
import './markers.css';
import styles from './map.module.css';

interface RestaurantMapProps {
  restaurants: Restaurant[];
  center: Coordinates | null;
  selectedId?: string | null;
  onSelect?: (id: string) => void;
}

const DEFAULT_CENTER: [number, number] = [37.7749, -122.4194];

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** Circular navy marker showing the rating; champagne + enlarged when selected. */
function markerIcon(rating: number, selected: boolean): L.DivIcon {
  return L.divIcon({
    className: '',
    html: `<div class="fsc-marker ${selected ? 'fsc-marker--selected' : ''}">${rating.toFixed(1)}</div>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -18],
  });
}

function createClusterIcon(cluster: { getChildCount: () => number }): L.DivIcon {
  return L.divIcon({
    html: `<div class="fsc-cluster">${cluster.getChildCount()}</div>`,
    className: '',
    iconSize: [40, 40],
  });
}

/** Fits the map to all markers whenever results change; falls back to center. */
function FitBounds({ points, center }: { points: [number, number][]; center: Coordinates | null }) {
  const map = useMap();
  const key = JSON.stringify(points);
  useEffect(() => {
    if (points.length > 1) {
      map.fitBounds(points, { padding: [48, 48], maxZoom: 15 });
    } else if (points.length === 1) {
      map.setView(points[0], 15);
    } else if (center) {
      map.setView([center.latitude, center.longitude], 13);
    }
    // key encodes the point set; center handled inside.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

/** Pans/zooms to the selected restaurant (respecting reduced-motion). */
function FlyToSelected({
  selectedId,
  byId,
}: {
  selectedId?: string | null;
  byId: Map<string, Restaurant>;
}) {
  const map = useMap();
  useEffect(() => {
    if (!selectedId) return;
    const restaurant = byId.get(selectedId);
    if (!restaurant) return;
    const target: [number, number] = [
      restaurant.coordinates.latitude,
      restaurant.coordinates.longitude,
    ];
    const zoom = Math.max(map.getZoom(), 14);
    if (prefersReducedMotion()) map.setView(target, zoom);
    else map.flyTo(target, zoom, { duration: 0.6 });
  }, [map, selectedId, byId]);
  return null;
}

export function RestaurantMap({ restaurants, center, selectedId, onSelect }: RestaurantMapProps) {
  const byId = useMemo(() => new Map(restaurants.map((r) => [r.id, r])), [restaurants]);
  const points = useMemo<[number, number][]>(
    () => restaurants.map((r) => [r.coordinates.latitude, r.coordinates.longitude]),
    [restaurants],
  );
  const initialCenter: [number, number] = center
    ? [center.latitude, center.longitude]
    : (points[0] ?? DEFAULT_CENTER);

  return (
    <div className={styles.mapWrap}>
      <MapContainer center={initialCenter} zoom={13} scrollWheelZoom className={styles.map}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds points={points} center={center} />
        <FlyToSelected selectedId={selectedId} byId={byId} />
        <MarkerClusterGroup
          chunkedLoading
          showCoverageOnHover={false}
          iconCreateFunction={createClusterIcon}
        >
          {restaurants.map((restaurant) => (
            <Marker
              key={restaurant.id}
              position={[restaurant.coordinates.latitude, restaurant.coordinates.longitude]}
              icon={markerIcon(restaurant.rating, restaurant.id === selectedId)}
              eventHandlers={{ click: () => onSelect?.(restaurant.id) }}
            >
              <Popup>
                <MapMarkerPopup restaurant={restaurant} />
              </Popup>
            </Marker>
          ))}
        </MarkerClusterGroup>
      </MapContainer>
    </div>
  );
}
