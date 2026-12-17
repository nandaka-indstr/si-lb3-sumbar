"use client";

import { useEffect } from "react";
import { CircleMarker, MapContainer, TileLayer, useMap, useMapEvents } from "react-leaflet";

type Titik = { lat: number; lng: number };

function Klik({ onPilih }: { onPilih: (t: Titik) => void }) {
  useMapEvents({ click: (e) => onPilih({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

function Ikuti({ pusat, zoom }: { pusat: Titik; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([pusat.lat, pusat.lng], zoom);
  }, [map, pusat.lat, pusat.lng, zoom]);
  return null;
}

export default function PilihLokasiLeaflet({ titik, pusat, zoom, onPilih }: { titik: Titik | null; pusat: Titik; zoom: number; onPilih: (t: Titik) => void }) {
  return (
    <MapContainer center={[pusat.lat, pusat.lng]} zoom={zoom} scrollWheelZoom className="h-72 w-full rounded-2xl border" attributionControl>
      <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution="&copy; OpenStreetMap" />
      <Klik onPilih={onPilih} />
      <Ikuti pusat={pusat} zoom={zoom} />
      {titik ? <CircleMarker center={[titik.lat, titik.lng]} radius={10} pathOptions={{ color: "#fff", weight: 3, fillColor: "#3ddc97", fillOpacity: 1 }} /> : null}
    </MapContainer>
  );
}
