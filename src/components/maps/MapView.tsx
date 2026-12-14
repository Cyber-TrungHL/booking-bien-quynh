import { useEffect, useMemo } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import MarkerClusterGroup from 'react-leaflet-cluster';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css';
import 'react-leaflet-cluster/dist/assets/MarkerCluster.Default.css';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import type { GeoPoint } from '@/types/models';
import { DEMO_CENTER } from '@/data/seed/content';

export type MapKind = 'stay' | 'restaurant' | 'tour' | 'destination';

export interface MapPoint {
  id: string;
  kind: MapKind;
  title: string;
  subtitle?: string;
  location: GeoPoint;
  link: string;
}

const KIND_STYLE: Record<MapKind, { color: string; emoji: string; label: string }> = {
  stay: { color: '#0077B6', emoji: '🏨', label: 'Lưu trú' },
  restaurant: { color: '#FF9F43', emoji: '🦀', label: 'Nhà hàng' },
  tour: { color: '#10b981', emoji: '🚣', label: 'Trải nghiệm' },
  destination: { color: '#032B44', emoji: '🌅', label: 'Điểm tham quan' },
};

export const MAP_KIND_STYLE = KIND_STYLE;

function icon(kind: MapKind, active = false) {
  const s = KIND_STYLE[kind];
  return L.divIcon({
    className: 'bq-marker',
    html: `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center">
      <div style="display:grid;place-items:center;width:${active ? 44 : 36}px;height:${active ? 44 : 36}px;border-radius:9999px;background:${s.color};border:3px solid white;box-shadow:0 8px 18px rgba(3,43,68,.35);font-size:${active ? 20 : 16}px;transition:all .25s">${s.emoji}</div>
      <div style="width:3px;height:8px;background:${s.color};border-radius:2px"></div></div>`,
    iconSize: [0, 0],
  });
}

function FitBounds({ points }: { points: MapPoint[] }) {
  const map = useMap();
  useEffect(() => {
    if (!points.length) return;
    const b = L.latLngBounds(points.map((p) => [p.location.lat, p.location.lng] as [number, number]));
    map.fitBounds(b.pad(0.2), { maxZoom: 14, animate: true });
  }, [points, map]);
  return null;
}

function FlyTo({ target }: { target?: MapPoint | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.location.lat, target.location.lng], 15, { duration: 0.8 });
  }, [target, map]);
  return null;
}

export function directionsUrl(p: GeoPoint) {
  return `https://www.openstreetmap.org/directions?to=${p.lat}%2C${p.lng}#map=15/${p.lat}/${p.lng}`;
}

/** Bản đồ Leaflet + OpenStreetMap, marker theo loại dịch vụ, clustering, popup. */
export default function MapView({ points, height = 520, activeId, focus, cluster = true }: { points: MapPoint[]; height?: number | string; activeId?: string | null; focus?: MapPoint | null; cluster?: boolean }) {
  const markers = useMemo(
    () =>
      points.map((p) => (
        <Marker key={p.id} position={[p.location.lat, p.location.lng]} icon={icon(p.kind, p.id === activeId)}>
          <Popup>
            <div className="min-w-48 font-sans">
              <p className="text-[11px] font-semibold tracking-wider uppercase" style={{ color: KIND_STYLE[p.kind].color }}>
                {KIND_STYLE[p.kind].label}
              </p>
              <p className="mt-0.5 text-sm font-bold text-ocean-deep">{p.title}</p>
              {p.subtitle && <p className="text-xs text-muted">{p.subtitle}</p>}
              <p className="mt-1 text-[10px] text-amber-700">Vị trí minh hoạ (demo) – cần xác minh</p>
              <div className="mt-2 flex gap-3 text-xs font-semibold">
                <Link to={p.link} className="text-ocean">
                  Xem chi tiết
                </Link>
                <a href={directionsUrl(p.location)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-ocean">
                  Chỉ đường <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          </Popup>
        </Marker>
      )),
    [points, activeId],
  );
  return (
    <div style={{ height }} className="relative overflow-hidden rounded-3xl border border-line" data-lenis-prevent>
      <MapContainer center={[DEMO_CENTER.lat, DEMO_CENTER.lng]} zoom={12} scrollWheelZoom className="size-full" aria-label="Bản đồ khám phá">
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {cluster ? <MarkerClusterGroup chunkedLoading>{markers}</MarkerClusterGroup> : markers}
        <FitBounds points={points} />
        <FlyTo target={focus} />
      </MapContainer>
      <div className="pointer-events-none absolute bottom-3 left-3 z-[400] rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-amber-800 shadow">
        Toạ độ minh hoạ cho bản demo – không phải vị trí doanh nghiệp thật
      </div>
    </div>
  );
}
