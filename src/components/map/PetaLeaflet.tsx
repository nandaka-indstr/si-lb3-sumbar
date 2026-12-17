"use client";

import { useEffect } from "react";
import L from "leaflet";
import { CircleMarker, MapContainer, Marker, Polyline, Popup, TileLayer, Tooltip, useMap } from "react-leaflet";
import type { GarisPeta, MarkerPeta, PetaProps } from "./types";

const TRUK_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></svg>';

function ikonTruk(warna: string) {
  return L.divIcon({
    className: "truk-icon",
    html: `<div style="background:${warna};border:2px solid white;border-radius:9999px;width:30px;height:30px;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 5px rgba(0,0,0,.45)">${TRUK_SVG}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

function FitBounds({ titik, kunci }: { titik: [number, number][]; kunci?: string }) {
  const map = useMap();
  useEffect(() => {
    const fit = () => {
      map.invalidateSize();
      if (titik.length > 1) map.fitBounds(L.latLngBounds(titik), { padding: [30, 30], maxZoom: 13 });
      else if (titik.length === 1) map.setView(titik[0], 12);
    };
    const t = setTimeout(fit, 150);
    return () => clearTimeout(t);
    // hanya saat kunci berubah supaya tidak mengganggu zoom pengguna
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kunci, map]);
  return null;
}

function Isi({ m }: { m: MarkerPeta }) {
  if (!m.popup?.length) return null;
  return (
    <Popup>
      <div className="text-xs">
        {m.popup.map((l, i) => (
          <div key={i} className={i === 0 ? "mb-1 text-sm font-semibold" : ""}>
            {l}
          </div>
        ))}
      </div>
    </Popup>
  );
}

export default function PetaLeaflet({ markers = [], garis = [], center = [-0.74, 100.8], zoom = 8, tinggi = 420, fit = true, fitKey, legenda }: PetaProps) {
  const semuaTitik: [number, number][] = [...markers.map((m) => [m.lat, m.lng] as [number, number]), ...garis.flatMap((g: GarisPeta) => g.titik)];
  return (
    <div className="relative isolate overflow-hidden rounded-lg border" style={{ height: tinggi }}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} style={{ height: "100%", width: "100%" }}>
        <TileLayer attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        {garis.map((g) => (
          <Polyline key={g.id} positions={g.titik} pathOptions={{ color: g.warna, weight: g.tebal ?? 3, opacity: g.opasitas ?? 0.8, dashArray: g.putus ? "6 6" : undefined }}>
            {g.label ? <Tooltip sticky>{g.label}</Tooltip> : null}
          </Polyline>
        ))}
        {markers.map((m) =>
          m.jenis === "truk" ? (
            <Marker key={m.id} position={[m.lat, m.lng]} icon={ikonTruk(m.warna)}>
              {m.label ? <Tooltip direction="top" offset={[0, -14]}>{m.label}</Tooltip> : null}
              <Isi m={m} />
            </Marker>
          ) : (
            <CircleMarker key={m.id} center={[m.lat, m.lng]} radius={m.radius ?? 7} pathOptions={{ color: "#ffffff", weight: 1.5, fillColor: m.warna, fillOpacity: 0.95 }}>
              {m.label ? <Tooltip direction="top">{m.label}</Tooltip> : null}
              <Isi m={m} />
            </CircleMarker>
          ),
        )}
        {fit ? <FitBounds titik={semuaTitik} kunci={fitKey ?? String(semuaTitik.length)} /> : null}
      </MapContainer>
      {legenda?.length ? (
        <div className="pointer-events-none absolute right-2 bottom-2 z-[500] rounded-md bg-white/95 px-2 py-1.5 text-[11px] shadow">
          {legenda.map((l) => (
            <div key={l.label} className="flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-full" style={{ background: l.warna }} />
              {l.label}
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
}
