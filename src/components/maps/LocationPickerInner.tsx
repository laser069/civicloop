"use client";
import { LocateFixed } from "lucide-react";
import { useEffect, useState } from "react";
import {
  MapContainer,
  Marker,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { formatCoordinates } from "../../utils/formatters";
import { defaultMarkerIcon } from "./leafletIcon";

interface Coordinates {
  latitude: number;
  longitude: number;
}

interface LocationPickerProps {
  value: Coordinates | null;
  onChange: (coords: Coordinates) => void;
  disabled?: boolean;
}

const DEFAULT_CENTER: [number, number] = [11.0168, 76.9558];

function MapClickHandler({
  onSelect,
  disabled,
}: {
  onSelect: (coords: Coordinates) => void;
  disabled: boolean;
}) {
  useMapEvents({
    click(event) {
      if (!disabled) {
        onSelect({
          latitude: Number(event.latlng.lat.toFixed(6)),
          longitude: Number(event.latlng.lng.toFixed(6)),
        });
      }
    },
  });
  return null;
}

function MapCenterUpdater({ coords }: { coords: Coordinates | null }) {
  const map = useMap();
  useEffect(() => {
    if (coords) {
      map.setView([coords.latitude, coords.longitude], map.getZoom());
    }
  }, [coords, map]);
  return null;
}

export function LocationPickerInner({
  value,
  onChange,
  disabled = false,
}: LocationPickerProps) {
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError(
        "Geolocation is not supported by your browser. Click on the map to place a pin."
      );
      return;
    }

    setLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocating(false);
        onChange({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        });
      },
      () => {
        setLocating(false);
        setGeoError(
          "Could not get your current location. Click on the map to place a pin manually."
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const center: [number, number] = value
    ? [value.latitude, value.longitude]
    : DEFAULT_CENTER;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={handleUseCurrentLocation}
          disabled={disabled || locating}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <LocateFixed className="h-4 w-4 text-blue-600" />
          <span>{locating ? "Locating..." : "Use current location"}</span>
        </button>
        <span className="text-xs text-slate-600">
          {value
            ? `Selected: ${formatCoordinates(value.latitude, value.longitude)}`
            : "Click on the map or drag the pin to select location"}
        </span>
      </div>

      {geoError ? (
        <p className="text-xs text-amber-700" role="alert">
          {geoError}
        </p>
      ) : null}

      <div className="h-64 w-full overflow-hidden rounded-xl border border-slate-300">
        <MapContainer
          center={center}
          zoom={14}
          className="h-full w-full"
          scrollWheelZoom
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onSelect={onChange} disabled={disabled} />
          <MapCenterUpdater coords={value} />
          {value ? (
            <Marker
              position={[value.latitude, value.longitude]}
              icon={defaultMarkerIcon}
              draggable={!disabled}
              eventHandlers={{
                dragend(event) {
                  const latlng = event.target.getLatLng();
                  onChange({
                    latitude: Number(latlng.lat.toFixed(6)),
                    longitude: Number(latlng.lng.toFixed(6)),
                  });
                },
              }}
            />
          ) : null}
        </MapContainer>
      </div>
    </div>
  );
}
