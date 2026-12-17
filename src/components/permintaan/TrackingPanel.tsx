"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock, Navigation, Phone, Truck } from "lucide-react";
import { Peta } from "@/components/map/Peta";
import { WARNA_PETA, type MarkerPeta, type GarisPeta } from "@/components/map/types";
import { Badge, Progress } from "@/components/ui";
import { StatusBadge } from "@/components/badges";

type Data = {
  status: string;
  asal: { nama: string; lat: number; lng: number };
  depot: { nama: string; lat: number; lng: number };
  kendaraan: { nopol: string; jenis: string; kapasitasKg: number } | null;
  pengemudi: { nama: string; noHp: string } | null;
  etaJemput: string | null;
  posisi: { lat: number; lng: number } | null;
  progress?: number;
  etaRencana?: string;
  etaPerkiraan?: string;
  terlambat?: boolean;
  terlambatMenit?: number;
  rute?: [number, number][];
  jejak?: [number, number][];
  tujuan?: { nama: string; lat: number; lng: number };
};

const jamWib = (s?: string | null) => (s ? new Date(s).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" }) + " WIB" : "-");

/** P5: peta posisi kendaraan (auto-refresh tiap 5 detik), asal–tujuan, rute, ETA. */
export function TrackingPanel({ permintaanId, statusAwal }: { permintaanId: number; statusAwal: string }) {
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();
  const statusRef = useRef(statusAwal);

  useEffect(() => {
    let batal = false;
    const muat = async () => {
      try {
        const r = await fetch(`/api/tracking/${permintaanId}`, { cache: "no-store" });
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const j = (await r.json()) as Data;
        if (batal) return;
        setD(j);
        setErr(null);
        if (j.status !== statusRef.current) {
          statusRef.current = j.status;
          router.refresh();
        }
      } catch (e) {
        if (!batal) setErr(e instanceof Error ? e.message : "Gagal memuat posisi");
      }
    };
    const awal = setTimeout(muat, 0);
    const t = setInterval(muat, 5000);
    return () => {
      batal = true;
      clearTimeout(awal);
      clearInterval(t);
    };
  }, [permintaanId, router]);

  if (!d) return <div className="flex h-80 items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground">{err ? `Gagal memuat: ${err}` : "Memuat posisi kendaraan…"}</div>;

  const markers: MarkerPeta[] = [
    { id: "asal", lat: d.asal.lat, lng: d.asal.lng, warna: WARNA_PETA.industri, radius: 8, label: `Asal: ${d.asal.nama}`, popup: ["Asal (TPS penghasil)", d.asal.nama] },
  ];
  if (d.tujuan) markers.push({ id: "tujuan", lat: d.tujuan.lat, lng: d.tujuan.lng, warna: WARNA_PETA.fasilitas, radius: 9, label: `Tujuan: ${d.tujuan.nama}`, popup: ["Tujuan (fasilitas DLH)", d.tujuan.nama] });
  else markers.push({ id: "depot", lat: d.depot.lat, lng: d.depot.lng, warna: WARNA_PETA.pengelola, radius: 7, label: `Depot: ${d.depot.nama}` });
  if (d.posisi && d.kendaraan)
    markers.push({
      id: "truk",
      jenis: "truk",
      lat: d.posisi.lat,
      lng: d.posisi.lng,
      warna: d.terlambat ? WARNA_PETA.terlambat : d.status === "DALAM_PERJALANAN" ? WARNA_PETA.jalan : WARNA_PETA.siaga,
      label: d.kendaraan.nopol,
      popup: [d.kendaraan.nopol, d.kendaraan.jenis, d.pengemudi ? `Pengemudi: ${d.pengemudi.nama}` : ""].filter(Boolean),
    });
  const garis: GarisPeta[] = [];
  if (d.rute) garis.push({ id: "rute", titik: d.rute, warna: "#64748b", tebal: 3, putus: true, opasitas: 0.7, label: "Rute rencana" });
  if (d.jejak && d.jejak.length > 1) garis.push({ id: "jejak", titik: d.posisi ? [...d.jejak, [d.posisi.lat, d.posisi.lng]] : d.jejak, warna: WARNA_PETA.pengelola, tebal: 4, label: "Jejak tercatat" });

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <Peta markers={markers} garis={garis} tinggi={380} fitKey={d.tujuan ? "jalan" : "awal"} legenda={[{ warna: WARNA_PETA.industri, label: "Asal" }, { warna: WARNA_PETA.fasilitas, label: "Fasilitas tujuan" }, { warna: WARNA_PETA.jalan, label: "Kendaraan" }]} />
      </div>
      <div className="flex flex-col gap-3 text-sm">
        <div className="flex items-center gap-2">
          <StatusBadge status={d.status} />
          {d.terlambat ? <Badge variant="red">Terlambat {d.terlambatMenit} mnt (simulasi)</Badge> : null}
          <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
            <span className="size-2 animate-pulse rounded-full bg-emerald-500" /> live · 5 dtk
          </span>
        </div>
        {d.progress !== undefined ? (
          <div>
            <div className="mb-1 flex justify-between text-xs text-muted-foreground">
              <span>Progres perjalanan</span>
              <span>{Math.round(d.progress * 100)}%</span>
            </div>
            <Progress value={d.progress * 100} barClassName={d.terlambat ? "bg-red-500" : "bg-amber-500"} />
          </div>
        ) : null}
        <ul className="space-y-2">
          <li className="flex items-start gap-2">
            <Clock className="mt-0.5 size-4 text-muted-foreground" />
            <span>
              {d.etaRencana ? (
                <>
                  ETA rencana <b>{jamWib(d.etaRencana)}</b>
                  <br />
                  {d.status === "DALAM_PERJALANAN" ? "Perkiraan tiba" : "Tiba"} <b>{jamWib(d.etaPerkiraan)}</b>
                </>
              ) : (
                <>ETA jemput {jamWib(d.etaJemput)}</>
              )}
            </span>
          </li>
          <li className="flex items-start gap-2">
            <Truck className="mt-0.5 size-4 text-muted-foreground" />
            <span>{d.kendaraan ? `${d.kendaraan.nopol} · ${d.kendaraan.jenis}` : "Kendaraan belum ditugaskan"}</span>
          </li>
          {d.pengemudi ? (
            <li className="flex items-start gap-2">
              <Phone className="mt-0.5 size-4 text-muted-foreground" />
              <span>
                {d.pengemudi.nama} · {d.pengemudi.noHp}
              </span>
            </li>
          ) : null}
          {d.tujuan ? (
            <li className="flex items-start gap-2">
              <Navigation className="mt-0.5 size-4 text-muted-foreground" />
              <span>Tujuan: {d.tujuan.nama}</span>
            </li>
          ) : null}
        </ul>
        <p className="text-xs text-muted-foreground">GPS disimulasikan: posisi dihitung dari waktu berangkat × kecepatan simulasi, diinterpolasi sepanjang rute.</p>
      </div>
    </div>
  );
}
