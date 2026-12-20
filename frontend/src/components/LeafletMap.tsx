import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import { Workspace } from '@/types';

// Fix default Leaflet marker icon paths in Vite builds
const markerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

interface LeafletMapProps {
  workspaces: Workspace[];
  height?: string;
}

export function LeafletMap({ workspaces, height = '460px' }: LeafletMapProps) {
  const center: [number, number] =
    workspaces.length > 0
      ? [workspaces[0].latitude, workspaces[0].longitude]
      : [37.7749, -122.4194];

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 shadow-sm" style={{ height }}>
      <MapContainer center={center} zoom={4} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {workspaces.map((ws) => (
          <Marker key={ws.id} position={[ws.latitude, ws.longitude]} icon={markerIcon}>
            <Popup>
              <div className="min-w-[180px] space-y-1">
                <p className="font-semibold text-navy-900">{ws.name}</p>
                <p className="text-xs text-slate-500">
                  {ws.address}, {ws.city}
                </p>
                {ws.minPricePerDay ? (
                  <p className="text-xs font-bold text-indigo-600">
                    From ₹{ws.minPricePerDay.toLocaleString('en-IN')}/day
                  </p>
                ) : null}
                <Link
                  to={`/workspaces/${ws.id}`}
                  className="mt-1 inline-block text-xs font-semibold text-indigo-600 underline"
                >
                  View & Book →
                </Link>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
