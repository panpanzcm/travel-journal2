import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import { LatLngExpression } from 'leaflet';
import L from 'leaflet';
import { pageApi, notebookApi } from '../api/routes';

interface PageData {
  id: number;
  title: string;
  location_name: string;
  latitude: number | null;
  longitude: number | null;
  order_index: number;
}

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

function createNumberedIcon(num: number) {
  return L.divIcon({
    html: `<div style="
      background: #3b82f6;
      color: white;
      width: 28px;
      height: 28px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      font-size: 14px;
      border: 2px solid white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    ">${num}</div>`,
    className: '',
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function FitBounds({ locations }: { locations: [number, number][] }) {
  const map = useMap();
  useEffect(() => {
    if (locations.length > 0) {
      const bounds = L.latLngBounds(locations.map(([lat, lng]) => L.latLng(lat, lng)));
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [locations, map]);
  return null;
}

export default function RouteMap() {
  const { id } = useParams<{ id: string }>();
  const [notebook, setNotebook] = useState<any>(null);
  const [pages, setPages] = useState<PageData[]>([]);
  const [loading, setLoading] = useState(true);
  const [lineMode, setLineMode] = useState<'direct' | 'road'>('direct');

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [nbRes, pagesRes] = await Promise.all([
        notebookApi.get(Number(id)),
        pageApi.list(Number(id)),
      ]);
      setNotebook(nbRes.data.notebook);
      setPages(
        (pagesRes.data.pages || [])
          .filter((p: any) => p.latitude && p.longitude)
          .sort((a: any, b: any) => a.order_index - b.order_index)
      );
    } catch {} finally {
      setLoading(false);
    }
  };

  const locations: [number, number][] = pages.map((p) => [p.latitude!, p.longitude!]);
  const center: LatLngExpression = locations[0] || [39.9, 116.4];
  const colorGradient = locations.map((_, i) =>
    i / Math.max(locations.length - 1, 1)
  );

  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>;

  return (
    <div className="h-screen flex flex-col">
      <header className="bg-white shadow-sm px-4 py-2 flex items-center justify-between shrink-0 z-10">
        <div className="flex items-center gap-3">
          <Link to={`/notebooks/${id}`} className="text-gray-500 hover:text-gray-700">← 返回</Link>
          <span className="text-gray-300">|</span>
          <span className="font-bold">{notebook?.title} · 路线图</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm text-gray-500">{pages.length} 个地点</span>
          <div className="flex bg-gray-100 rounded-lg overflow-hidden">
            <button
              onClick={() => setLineMode('direct')}
              className={`px-3 py-1.5 text-sm ${lineMode === 'direct' ? 'bg-blue-500 text-white' : 'text-gray-600'}`}
            >
              直线
            </button>
            <button
              onClick={() => setLineMode('road')}
              className={`px-3 py-1.5 text-sm ${lineMode === 'road' ? 'bg-blue-500 text-white' : 'text-gray-600'}`}
            >
              公路
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1">
        <MapContainer
          center={center}
          zoom={13}
          style={{ width: '100%', height: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <FitBounds locations={locations} />

          {pages.map((p, i) => (
            <Marker key={p.id} position={[p.latitude!, p.longitude!]} icon={createNumberedIcon(i + 1)}>
              <Popup>
                <div className="text-sm">
                  <div className="font-bold">{p.title}</div>
                  <div className="text-gray-500">{p.location_name}</div>
                </div>
              </Popup>
            </Marker>
          ))}

          {locations.length > 1 && lineMode === 'direct' && (
            <Polyline
              positions={locations}
              pathOptions={{
                color: '#3b82f6',
                weight: 3,
                opacity: 0.7,
                dashArray: '10 5',
              }}
            />
          )}
        </MapContainer>
      </div>

      <div className="bg-white border-t px-4 py-2 overflow-x-auto shrink-0">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-medium text-gray-700">路线：</span>
          {pages.map((p, i) => (
            <span key={p.id} className="flex items-center gap-1 whitespace-nowrap">
              {i > 0 && <span className="text-gray-400">→</span>}
              <span
                className="w-5 h-5 rounded-full bg-blue-500 text-white text-xs flex items-center justify-center font-bold"
              >
                {i + 1}
              </span>
              <span className="text-gray-600">{p.location_name || p.title}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
