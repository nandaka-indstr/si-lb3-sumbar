"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Peta } from "@/components/map/Peta";
import { WARNA_PETA, type GarisPeta, type MarkerPeta } from "@/components/map/types";
import { StatusKendaraanBadge } from "@/components/badges";
import { Badge, Progress } from "@/components/ui";

type K = {
  id: number;
  nopol: string;
  jenis: string;
  kapasitasKg: number;
  status: string;
  lat: number;
  lng: number;
  terlambat: boolean;
  progress: number | null;
  rute: [number, number][] | null;
  muatanKg: number;
  pengemudi: string | null;
  order: { id: number; kode: string; penghasil: string } | null;
  tujuan: string | null;
};
type Data = { depot: { lat: number; lng: number; nama: string }; kendaraan: K[] };

const warnaStatus = (k: K) => (k.terlambat ? WARNA_PETA.terlambat : k.status === "DALAM_PERJALANAN" ? WARNA_PETA.jalan : k.status === "TIBA" ? WARNA_PETA.tiba : k.status === "PERAWATAN" ? "#94a3b8" : WARNA_PETA.siaga);
const kg = (n: number) => `${Math.round(n).toLocaleString("id-ID")} kg`;

export function ArmadaLive({ fasilitas }: { fasilitas: { id: number; nama: string; lat: number; lng: number }[] }) {
  const [d, setD] = useState<Data | null>(null);
  useEffect(() => {
    let batal = false;
    const muat = async () => {
      const r = await fetch("/api/armada", { cache: "no-store" });
      if (r.ok && !batal) setD(await r.json());
    };
    const a = setTimeout(muat, 0);
    const t = setInterval(muat, 5000);
    return () => {
      batal = true;
      clearTimeout(a);
      clearInterval(t);
    };
  }, []);
  if (!d) return <div className="flex h-96 items-center justify-center rounded-lg border bg-muted text-sm text-muted-foreground">Memuat posisi armada…</div>;

  // kendaraan di depot ditumpuk → beri sedikit offset agar terlihat
  let idxDepot = 0;
  const markers: MarkerPeta[] = [
    { id: "depot", lat: d.depot.lat, lng: d.depot.lng, warna: WARNA_PETA.pengelola, radius: 11, label: `Depot ${d.depot.nama}` },
    ...fasilitas.map((f) => ({ id: `f${f.id}`, lat: f.lat, lng: f.lng, warna: WARNA_PETA.fasilitas, radius: 9, label: f.nama })),
    ...d.kendaraan.map((k) => {
      const diDepot = k.status === "SIAGA" || k.status === "PERAWATAN";
      const off = diDepot ? idxDepot++ * 0.004 : 0;
      return {
        id: `k${k.id}`,
        jenis: "truk" as const,
        lat: k.lat + off,
        lng: k.lng + off,
        warna: warnaStatus(k),
        label: k.nopol,
        popup: [k.nopol, `${k.jenis} · kapasitas ${kg(k.kapasitasKg)}`, `Status: ${k.status}${k.terlambat ? " (terlambat)" : ""}`, k.order ? `Muatan ${kg(k.muatanKg)} · ${k.order.kode}` : "Tanpa muatan", k.pengemudi ? `Pengemudi: ${k.pengemudi}` : "", k.tujuan ? `Tujuan: ${k.tujuan}` : ""].filter(Boolean),
      };
    }),
  ];
  const garis: GarisPeta[] = d.kendaraan.filter((k) => k.rute).map((k) => ({ id: `r${k.id}`, titik: k.rute!, warna: warnaStatus(k), tebal: 3, putus: true, opasitas: 0.6, label: k.nopol }));

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <div className="lg:col-span-2">
        <Peta
          markers={markers}
          garis={garis}
          tinggi={480}
          fitKey="armada"
          legenda={[
            { warna: WARNA_PETA.siaga, label: "Siaga (di depot)" },
            { warna: WARNA_PETA.jalan, label: "Dalam perjalanan" },
            { warna: WARNA_PETA.terlambat, label: "Terlambat" },
            { warna: WARNA_PETA.tiba, label: "Tiba di fasilitas" },
          ]}
        />
      </div>
      <ul className="flex flex-col gap-2">
        {d.kendaraan.map((k) => (
          <li key={k.id} className="rounded-lg border bg-white p-3 text-sm">
            <div className="flex items-center gap-2">
              <span className="inline-block size-2.5 rounded-full" style={{ background: warnaStatus(k) }} />
              <span className="font-mono font-semibold">{k.nopol}</span>
              <StatusKendaraanBadge status={k.status} />
              {k.terlambat ? <Badge variant="red">Terlambat</Badge> : null}
            </div>
            <p className="text-xs text-muted-foreground">
              {k.jenis} · {kg(k.kapasitasKg)}
            </p>
            {k.order ? (
              <p className="mt-1 text-xs">
                <Link href={`/pengelola/order/${k.order.id}`} className="font-mono text-primary hover:underline">
                  {k.order.kode}
                </Link>{" "}
                · {k.order.penghasil} · muatan {kg(k.muatanKg)} {k.pengemudi ? `· ${k.pengemudi}` : ""}
              </p>
            ) : null}
            {k.progress !== null ? <Progress value={k.progress * 100} className="mt-2 h-1.5" barClassName={k.terlambat ? "bg-red-500" : "bg-amber-500"} /> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
