"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { LocateFixed, MapPin } from "lucide-react";
import { Button } from "@/components/ui";

const PilihLokasiLeaflet = dynamic(() => import("./PilihLokasiLeaflet"), {
  ssr: false,
  loading: () => <div className="flex h-72 items-center justify-center rounded-2xl border bg-muted text-sm text-muted-foreground">Memuat peta…</div>,
});

type Titik = { lat: number; lng: number };
/** Batas kasar Provinsi Sumatera Barat (termasuk Kep. Mentawai). Validasi akhir ada di server. */
export const BATAS_SUMBAR = { latMin: -3.6, latMax: 1.0, lngMin: 98.5, lngMax: 102.0 };
export const dalamSumbar = (t: Titik) => t.lat >= BATAS_SUMBAR.latMin && t.lat <= BATAS_SUMBAR.latMax && t.lng >= BATAS_SUMBAR.lngMin && t.lng <= BATAS_SUMBAR.lngMax;

/**
 * Input titik lokasi: klik peta atau pakai GPS perangkat. Mengirim `lat` & `lng` lewat input hidden.
 * `pusat` mengikuti kab/kota yang dipilih di form.
 */
export function PilihLokasi({ pusat, nameLat = "lat", nameLng = "lng" }: { pusat: Titik | null; nameLat?: string; nameLng?: string }) {
  const [titik, setTitik] = useState<Titik | null>(null);
  const [pesan, setPesan] = useState<string | null>(null);
  const pusatPeta = titik ?? pusat ?? { lat: -0.75, lng: 100.4 };
  const zoom = titik || pusat ? 12 : 8;

  const pilih = (t: Titik) => {
    if (!dalamSumbar(t)) {
      setPesan("Titik berada di luar Sumatera Barat. Pilih lokasi di dalam provinsi.");
      return;
    }
    setPesan(null);
    setTitik({ lat: Math.round(t.lat * 1e6) / 1e6, lng: Math.round(t.lng * 1e6) / 1e6 });
  };

  const pakaiGps = () => {
    if (!navigator.geolocation) return setPesan("Perangkat tidak mendukung GPS. Klik peta untuk memilih lokasi.");
    setPesan("Mengambil lokasi…");
    navigator.geolocation.getCurrentPosition(
      (p) => pilih({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setPesan("Izin lokasi ditolak atau gagal. Klik peta untuk memilih lokasi."),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  };

  return (
    <div className="flex flex-col gap-2">
      <PilihLokasiLeaflet titik={titik} pusat={pusatPeta} zoom={zoom} onPilih={pilih} />
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="flex items-center gap-1 text-muted-foreground">
          <MapPin className="size-3.5" />
          {titik ? `Titik dipilih: ${titik.lat}, ${titik.lng}` : "Klik peta untuk menandai lokasi Anda."}
        </span>
        <Button type="button" variant="outline" size="sm" onClick={pakaiGps}>
          <LocateFixed /> Pakai lokasi saya
        </Button>
      </div>
      {pesan ? <p className="text-xs text-amber-700">{pesan}</p> : null}
      <input type="hidden" name={nameLat} value={titik?.lat ?? ""} />
      <input type="hidden" name={nameLng} value={titik?.lng ?? ""} />
    </div>
  );
}
