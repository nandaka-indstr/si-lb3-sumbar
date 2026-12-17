"use client";

import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import { ChevronDown, ChevronRight, RotateCcw, Trophy } from "lucide-react";
import { BOBOT_SAW_DEFAULT } from "@/config/regulasi";
import { hitungSaw, JENIS_KRITERIA, LABEL_KRITERIA, normalisasiBobot, type Bobot, type KriteriaSaw } from "@/lib/domain/saw";
import { BadgeTersertifikasi } from "@/components/sertifikasi";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, TBody, TD, TH, THead, TR, Table } from "@/components/ui";

export type AlternatifRow = {
  id: number;
  nama: string;
  wilayah: string;
  biaya: number;
  jarak: number;
  ketepatan: number;
  kesesuaian: number;
  biayaLimbah: number;
  biayaAngkut: number;
  jadwalTercepat: string | null;
  orderSelesai: number;
  tonaseKg: number;
  leadTimeJam: number;
  tersertifikasi: boolean;
};

const K: KriteriaSaw[] = ["biaya", "jarak", "ketepatan", "kesesuaian"];
const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");
const fmtNilai = (k: KriteriaSaw, v: number) => (k === "biaya" ? rp(v) : k === "jarak" ? `${v.toLocaleString("id-ID")} km` : `${v.toLocaleString("id-ID")}%`);

export function CariClient({ alternatif, jenis }: { alternatif: AlternatifRow[]; jenis: string[] }) {
  const [bobot, setBobot] = useState<Bobot>({ ...BOBOT_SAW_DEFAULT });
  const [buka, setBuka] = useState<number | null>(null);
  const hasil = useMemo(() => hitungSaw(alternatif, bobot), [alternatif, bobot]);
  const bn = normalisasiBobot(bobot);
  const byId = new Map(alternatif.map((a) => [a.id, a]));

  if (!alternatif.length)
    return (
      <Card className="p-5">
        <EmptyState judul="Tidak ada pengelola yang memenuhi filter" deskripsi="Coba kurangi jenis limbah, perluas kab/kota, atau naikkan batas biaya." />
      </Card>
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Peringkat pengelola (SAW)</CardTitle>
        <CardDescription>Normalisasi min-max: kriteria cost → (max − x)/(max − min), benefit → (x − min)/(max − min). Skor = Σ bobot × nilai normal.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-4 rounded-lg border bg-muted/40 p-4 sm:grid-cols-2 lg:grid-cols-4">
          {K.map((k) => (
            <label key={k} className="flex flex-col gap-1 text-sm">
              <span className="flex items-center justify-between">
                <span className="font-medium">
                  {LABEL_KRITERIA[k]} <Badge variant={JENIS_KRITERIA[k] === "cost" ? "orange" : "green"}>{JENIS_KRITERIA[k]}</Badge>
                </span>
                <span className="tabular-nums text-muted-foreground">
                  {bobot[k]} ({(bn[k] * 100).toFixed(0)}%)
                </span>
              </span>
              <input type="range" min={0} max={100} step={5} value={bobot[k]} onChange={(e) => setBobot({ ...bobot, [k]: Number(e.target.value) })} className="accent-teal-700" aria-label={`Bobot ${LABEL_KRITERIA[k]}`} />
            </label>
          ))}
          <div className="sm:col-span-2 lg:col-span-4">
            <Button variant="ghost" size="sm" onClick={() => setBobot({ ...BOBOT_SAW_DEFAULT })}>
              <RotateCcw /> Bobot default 40/25/20/15
            </Button>
          </div>
        </div>
        <Table>
          <THead>
            <tr>
              <TH>#</TH>
              <TH>Pengelola</TH>
              <TH className="text-right">Biaya total</TH>
              <TH className="text-right">Jarak</TH>
              <TH className="text-right">Tepat waktu</TH>
              <TH className="text-right">Verifikasi sesuai</TH>
              <TH className="text-right">Skor SAW</TH>
              <TH></TH>
            </tr>
          </THead>
          <TBody>
            {hasil.map((h) => {
              const a = byId.get(h.id as number)!;
              const terbuka = buka === a.id;
              return (
                <Fragment key={a.id}>
                  <TR className={h.peringkat === 1 ? "bg-emerald-50/60" : ""}>
                    <TD className="font-semibold">{h.peringkat === 1 ? <Trophy className="size-4 text-amber-500" /> : h.peringkat}</TD>
                    <TD>
                      <button className="flex items-center gap-1 text-left font-medium hover:underline" onClick={() => setBuka(terbuka ? null : a.id)}>
                        {terbuka ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
                        {a.nama}
                      </button>
                      {a.tersertifikasi ? (
                        <span className="ml-5 inline-block">
                          <BadgeTersertifikasi kecil />
                        </span>
                      ) : null}
                      <p className="pl-5 text-xs text-muted-foreground">
                        {a.wilayah} · jemput tercepat {a.jadwalTercepat ? new Date(a.jadwalTercepat).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", day: "numeric", month: "short" }) : "-"}
                      </p>
                    </TD>
                    <TD className="text-right tabular-nums">{rp(a.biaya)}</TD>
                    <TD className="text-right tabular-nums">{a.jarak.toLocaleString("id-ID")} km</TD>
                    <TD className="text-right tabular-nums">{a.ketepatan.toLocaleString("id-ID")}%</TD>
                    <TD className="text-right tabular-nums">{a.kesesuaian.toLocaleString("id-ID")}%</TD>
                    <TD className="text-right">
                      <span className="font-semibold tabular-nums">{h.skor.toFixed(3)}</span>
                    </TD>
                    <TD>
                      <div className="flex gap-1">
                        <Link href={`/penghasil/pengelola/${a.id}`} className="rounded-md border px-2 py-1 text-xs hover:bg-muted">
                          Kartu kinerja
                        </Link>
                        <Link href={`/penghasil/permintaan/baru?pengelola=${a.id}&jenis=${jenis.join(",")}`} className="rounded-md bg-primary px-2 py-1 text-xs text-white hover:bg-primary-800">
                          Ajukan
                        </Link>
                      </div>
                    </TD>
                  </TR>
                  {terbuka ? (
                    <tr>
                      <td colSpan={8} className="bg-slate-50 px-4 py-3">
                        <div className="grid gap-4 md:grid-cols-2">
                          <div>
                            <p className="mb-1 text-xs font-semibold text-muted-foreground uppercase">Rincian normalisasi</p>
                            <table className="w-full text-xs">
                              <thead>
                                <tr className="text-left text-muted-foreground">
                                  <th className="py-1">Kriteria</th>
                                  <th>Nilai</th>
                                  <th>Normal (r)</th>
                                  <th>Bobot (w)</th>
                                  <th>w × r</th>
                                </tr>
                              </thead>
                              <tbody>
                                {K.map((k) => (
                                  <tr key={k} className="border-t">
                                    <td className="py-1">{LABEL_KRITERIA[k]}</td>
                                    <td>{fmtNilai(k, h.nilai[k])}</td>
                                    <td>{h.normal[k].toFixed(3)}</td>
                                    <td>{bn[k].toFixed(2)}</td>
                                    <td className="font-medium">{h.kontribusi[k].toFixed(3)}</td>
                                  </tr>
                                ))}
                                <tr className="border-t font-semibold">
                                  <td className="py-1" colSpan={4}>
                                    Skor
                                  </td>
                                  <td>{h.skor.toFixed(3)}</td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                          <div className="text-xs">
                            <p className="mb-1 font-semibold text-muted-foreground uppercase">Kartu kinerja ringkas (K3)</p>
                            <ul className="space-y-1">
                              <li>Order selesai: <b>{a.orderSelesai}</b></li>
                              <li>Tonase diangkut: <b>{(a.tonaseKg / 1000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} ton</b></li>
                              <li>Rata-rata lead time permintaan → jemput: <b>{a.leadTimeJam.toFixed(1)} jam</b></li>
                              <li>Biaya limbah {rp(a.biayaLimbah)} + angkut {rp(a.biayaAngkut)}</li>
                            </ul>
                          </div>
                        </div>
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              );
            })}
          </TBody>
        </Table>
      </CardContent>
    </Card>
  );
}
