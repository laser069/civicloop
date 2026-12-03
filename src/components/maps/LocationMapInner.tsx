"use client";
import { MapContainer, Marker, TileLayer } from "react-leaflet";
import { formatCoordinates } from "../../utils/formatters";
import { defaultMarkerIcon } from "./leafletIcon";

interface LocationMapProps {
  latitude: number;
  longitude: number;
  addressDescription?: string;
}

export function LocationMapInner({
  latitude,
  longitude,
  addressDescription,
}: LocationMapProps) {
  return (
    <div className="space-y-2">
      <div className="h-60 w-full overflow-hidden rounded-xl border border-slate-200">
        <MapContainer
          center={[latitude, longitude]}
          zoom={15}
          className="h-full w-full"
          scrollWheelZoom={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={[latitude, longitude]} icon={defaultMarkerIcon} />
        </MapContainer>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        {addressDescription ? (
          <span className="font-medium text-slate-800">
            {addressDescription}
          </span>
        ) : null}
        <span className="font-mono">
          {formatCoordinates(latitude, longitude)}
        </span>
      </div>
    </div>
  );
}
