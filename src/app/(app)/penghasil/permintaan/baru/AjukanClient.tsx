"use client";

import { BadgeTersertifikasi } from "@/components/sertifikasi";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Calculator, LoaderCircle, Send, Warehouse } from "lucide-react";
import { bandingkanBiaya, ajukanPermintaan, type HasilBanding } from "@/app/actions/penghasil";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, Field, Input, Textarea } from "@/components/ui";
import { WARNA_LEVEL } from "@/components/badges";
import type { LevelMasaSimpan } from "@/lib/domain/masaSimpan";
import { cn } from "@/lib/utils";

type StokRow = { id: number; kode: string; nama: string; beratKg: number; kemasan: string; level: LevelMasaSimpan; sisa: string };
const rp = (n: number) => "Rp " + Math.round(n).toLocaleString("id-ID");
const kg = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} ton` : `${n.toLocaleString("id-ID", { maximumFractionDigits: 1 })} kg`);

export function AjukanClient({ stok, awal, pengelolaAwal, tanggalAwal, tanggalMin }: { stok: StokRow[]; awal: number[]; pengelolaAwal: number | null; tanggalAwal: string; tanggalMin: string }) {
  const [dipilih, setDipilih] = useState<number[]>(awal);
  const [tanggal, setTanggal] = useState(tanggalAwal);
  const [hasil, setHasil] = useState<HasilBanding | null>(null);
  const [pilihPg, setPilihPg] = useState<number | null>(pengelolaAwal);
  const [pending, start] = useTransition();
  const totalKg = stok.filter((s) => dipilih.includes(s.id)).reduce((a, s) => a + s.beratKg, 0);

  const toggle = (id: number) => {
    setDipilih((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id]));
    setHasil(null);
  };
  const bandingkan = () =>
    start(async () => {
      const h = await bandingkanBiaya(dipilih, tanggal);
      setHasil(h);
      if (h.opsi && !h.opsi.some((o) => o.cocok && o.pengelolaId === pilihPg)) setPilihPg(h.opsi.find((o) => o.cocok)?.pengelolaId ?? null);
    });

  if (!stok.length)
    return (
      <Card className="p-5">
        <EmptyState icon={<Warehouse />} judul="Tidak ada stok TPS yang bisa diajukan" deskripsi="Catat limbah yang dihasilkan terlebih dahulu di halaman Stok TPS." aksi={<Link className="text-sm text-primary underline" href="/penghasil/stok">Ke halaman Stok TPS</Link>} />
      </Card>
    );

  const cocok = hasil?.opsi?.filter((o) => o.cocok) ?? [];
  const tidak = hasil?.opsi?.filter((o) => !o.cocok) ?? [];

  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle>1. Pilih item stok TPS</CardTitle>
          <CardDescription>Total berat dihitung otomatis.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 md:grid-cols-2">
            {stok.map((s) => {
              const on = dipilih.includes(s.id);
              return (
                <label key={s.id} className={cn("flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition", on ? "border-primary bg-primary-50" : "hover:bg-muted")}>
                  <input type="checkbox" checked={on} onChange={() => toggle(s.id)} className="mt-1 size-4 accent-teal-700" />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-slate-100 px-1.5 font-mono text-xs font-semibold">{s.kode}</span>
                      <span className="text-sm font-medium">{s.nama}</span>
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      {kg(s.beratKg)} · {s.kemasan}
                      <Badge variant={WARNA_LEVEL[s.level].badge}>{s.sisa}</Badge>
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field label="Tanggal penjemputan diminta" htmlFor="tgl">
              <Input id="tgl" type="date" min={tanggalMin} value={tanggal} onChange={(e) => (setTanggal(e.target.value), setHasil(null))} />
            </Field>
            <div className="flex-1 text-sm">
              Dipilih <b>{dipilih.length}</b> item · total <b>{kg(totalKg)}</b>
            </div>
            <Button onClick={bandingkan} disabled={!dipilih.length || pending}>
              {pending ? <LoaderCircle className="animate-spin" /> : <Calculator />} Bandingkan biaya
            </Button>
          </div>
        </CardContent>
      </Card>

      {hasil && !hasil.ok ? <p className="rounded-md bg-red-50 p-3 text-sm text-red-800">{hasil.pesan}</p> : null}

      {hasil?.ok ? (
        <Card>
          <CardHeader>
            <CardTitle>2. Perbandingan biaya pengelola</CardTitle>
            <CardDescription>
              Biaya limbah = Σ berat × harga/kg; biaya angkut = jarak (haversine × 1,3) × 2 × tarif/km; total = maks(limbah + angkut, biaya minimum).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {!cocok.length ? <p className="text-sm text-red-700">Tidak ada pengelola yang memenuhi syarat untuk kombinasi limbah ini.</p> : null}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-muted/70 text-left text-xs text-muted-foreground uppercase">
                  <tr>
                    <th className="px-3 py-2"></th>
                    <th className="px-3 py-2">Pengelola</th>
                    <th className="px-3 py-2">Rincian per jenis</th>
                    <th className="px-3 py-2 text-right">Biaya angkut</th>
                    <th className="px-3 py-2 text-right">Total</th>
                    <th className="px-3 py-2 text-right">Jarak</th>
                    <th className="px-3 py-2">Jemput tercepat</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {cocok.map((o, i) => (
                    <tr key={o.pengelolaId} className={cn("cursor-pointer", pilihPg === o.pengelolaId ? "bg-primary-50" : "hover:bg-muted/50")} onClick={() => setPilihPg(o.pengelolaId)}>
                      <td className="px-3 py-2">
                        <input type="radio" name="pg-pilih" checked={pilihPg === o.pengelolaId} onChange={() => setPilihPg(o.pengelolaId)} className="accent-teal-700" aria-label={`Pilih ${o.nama}`} />
                      </td>
                      <td className="px-3 py-2">
                        <p className="flex flex-wrap items-center gap-1.5 font-medium">
                          {o.nama} {o.tersertifikasi ? <BadgeTersertifikasi kecil /> : null}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {o.wilayah} {i === 0 ? <Badge variant="green">Termurah</Badge> : null}
                        </p>
                      </td>
                      <td className="px-3 py-2 text-xs">
                        {o.rincian!.perJenis.map((p) => (
                          <div key={p.kode}>
                            <span className="font-mono">{p.kode}</span>: {kg(p.beratKg)} × {rp(p.hargaPerKg)} = <b>{rp(p.subtotal)}</b>
                          </div>
                        ))}
                        <div className="text-muted-foreground">Subtotal limbah {rp(o.rincian!.biayaLimbah)}</div>
                      </td>
                      <td className="px-3 py-2 text-right text-xs whitespace-nowrap">
                        {rp(o.rincian!.biayaAngkut)}
                        <div className="text-muted-foreground">
                          {o.rincian!.jarakKm.toLocaleString("id-ID")} km × 2 × {rp(o.rincian!.biayaAngkutPerKm)}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right font-semibold whitespace-nowrap">
                        {rp(o.rincian!.total)}
                        {o.rincian!.minimumDiterapkan ? <div className="text-[11px] font-normal text-amber-700">biaya minimum berlaku</div> : null}
                      </td>
                      <td className="px-3 py-2 text-right whitespace-nowrap">{o.jarakKm.toLocaleString("id-ID")} km</td>
                      <td className="px-3 py-2 whitespace-nowrap">{o.jadwalTercepat ? new Date(o.jadwalTercepat).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", weekday: "short", day: "numeric", month: "short" }) : "-"}</td>
                    </tr>
                  ))}
                  {tidak.map((o) => (
                    <tr key={o.pengelolaId} className="text-muted-foreground opacity-70">
                      <td className="px-3 py-2"></td>
                      <td className="px-3 py-2">{o.nama}</td>
                      <td className="px-3 py-2 text-xs" colSpan={5}>
                        Tidak memenuhi: {o.alasan.join("; ")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ActionForm action={ajukanPermintaan} className="flex flex-col gap-3 border-t pt-4">
              {dipilih.map((id) => (
                <input key={id} type="hidden" name="stokId" value={id} />
              ))}
              <input type="hidden" name="tanggal" value={tanggal} />
              <input type="hidden" name="pengelolaId" value={pilihPg ?? ""} />
              <Field label="Catatan untuk pengelola (opsional)" htmlFor="catatan">
                <Textarea id="catatan" name="catatan" rows={2} placeholder="mis. akses truk melalui gerbang belakang" />
              </Field>
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm">
                  Pengelola dipilih: <b>{cocok.find((o) => o.pengelolaId === pilihPg)?.nama ?? "—"}</b>
                </p>
                <SubmitButton>
                  <Send /> Ajukan permintaan
                </SubmitButton>
              </div>
            </ActionForm>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
