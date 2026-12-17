"use client";

import { useState, useTransition } from "react";
import { CalendarCheck, LoaderCircle, Sparkles } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { Button, Field, Input, Select } from "@/components/ui";
import { jadwalkanPermintaan, saranOtomatis } from "@/app/actions/pengelola";

type Opsi = { id: number; label: string; catatan?: string };

/** K4: form penugasan kendaraan, pengemudi, petugas, tanggal + saran otomatis. */
export function JadwalForm({
  permintaanId,
  tanggalAwal,
  tanggalMin,
  jamAwal,
  kendaraan,
  pengemudi,
  petugas,
  awal,
}: {
  permintaanId: number;
  tanggalAwal: string;
  tanggalMin: string;
  jamAwal: string;
  kendaraan: Opsi[];
  pengemudi: Opsi[];
  petugas: Opsi[];
  awal?: { kendaraanId: number; pengemudiId: number; petugasId: number };
}) {
  const [tanggal, setTanggal] = useState(tanggalAwal);
  const [k, setK] = useState(awal?.kendaraanId ?? 0);
  const [d, setD] = useState(awal?.pengemudiId ?? 0);
  const [p, setP] = useState(awal?.petugasId ?? 0);
  const [saran, setSaran] = useState<{ ok: boolean; pesan: string } | null>(null);
  const [pending, start] = useTransition();

  const minta = () =>
    start(async () => {
      const r = await saranOtomatis(permintaanId, tanggal);
      setSaran({ ok: r.ok, pesan: r.pesan });
      if (r.ok) {
        setK(r.kendaraanId);
        setD(r.pengemudiId);
        setP(r.petugasId);
      }
    });

  const opsi = (list: Opsi[]) =>
    list.map((o) => (
      <option key={o.id} value={o.id}>
        {o.label}
        {o.catatan ? ` — ${o.catatan}` : ""}
      </option>
    ));

  return (
    <ActionForm action={jadwalkanPermintaan} className="flex flex-col gap-3">
      <input type="hidden" name="id" value={permintaanId} />
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tanggal jemput" htmlFor="tanggal">
          <Input id="tanggal" name="tanggal" type="date" min={tanggalMin} value={tanggal} onChange={(e) => setTanggal(e.target.value)} required />
        </Field>
        <Field label="Perkiraan jam jemput (WIB)" htmlFor="jamEta">
          <Input id="jamEta" name="jamEta" type="time" defaultValue={jamAwal} required />
        </Field>
      </div>
      <Field label="Kendaraan" htmlFor="kendaraanId">
        <Select id="kendaraanId" name="kendaraanId" value={k || ""} onChange={(e) => setK(Number(e.target.value))} required>
          <option value="">— pilih kendaraan —</option>
          {opsi(kendaraan)}
        </Select>
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Pengemudi" htmlFor="pengemudiId">
          <Select id="pengemudiId" name="pengemudiId" value={d || ""} onChange={(e) => setD(Number(e.target.value))} required>
            <option value="">— pilih pengemudi —</option>
            {opsi(pengemudi)}
          </Select>
        </Field>
        <Field label="Petugas" htmlFor="petugasId">
          <Select id="petugasId" name="petugasId" value={p || ""} onChange={(e) => setP(Number(e.target.value))} required>
            <option value="">— pilih petugas —</option>
            {opsi(petugas)}
          </Select>
        </Field>
      </div>
      {saran ? <p className={saran.ok ? "rounded-md bg-violet-50 p-2 text-sm text-violet-900" : "rounded-md bg-amber-50 p-2 text-sm text-amber-900"}>{saran.pesan}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="secondary" onClick={minta} disabled={pending}>
          {pending ? <LoaderCircle className="animate-spin" /> : <Sparkles />} Saran otomatis
        </Button>
        <SubmitButton>
          <CalendarCheck /> Simpan jadwal
        </SubmitButton>
      </div>
      <p className="text-xs text-muted-foreground">Validasi: double-booking personel, kapasitas kendaraan per hari, izin angkut, jenis limbah diizinkan, dan dokumen kompetensi.</p>
    </ActionForm>
  );
}
