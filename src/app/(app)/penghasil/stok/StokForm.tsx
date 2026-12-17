"use client";

import { useMemo, useState } from "react";
import { Info, Plus, Snowflake } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { Field, Input, Select, Textarea } from "@/components/ui";
import { tambahStok } from "@/app/actions/penghasil";
import { hitungBatasSimpan } from "@/lib/domain/masaSimpan";
import { JENIS_KEMASAN } from "@/lib/domain/konstanta";

type Jenis = { id: number; kode: string; nama: string; kategori: number; sumber: string };

export function StokForm({ jenis, defaultTanggal }: { jenis: Jenis[]; defaultTanggal: string }) {
  const [jenisId, setJenisId] = useState<number>(0);
  const [pendingin, setPendingin] = useState(false);
  const [timbulan, setTimbulan] = useState("5");
  const [tgl, setTgl] = useState(defaultTanggal);
  const j = jenis.find((x) => x.id === jenisId);
  const pratinjau = useMemo(() => {
    if (!j || !tgl) return null;
    const d = new Date(`${tgl}:00+07:00`);
    if (Number.isNaN(d.getTime())) return null;
    return hitungBatasSimpan(d, { kode: j.kode, kategori: j.kategori, sumber: j.sumber, disimpanDiPendingin: pendingin, timbulanHarianKg: Number(timbulan) || 0 });
  }, [j, tgl, pendingin, timbulan]);

  return (
    <ActionForm
      action={tambahStok}
      className="grid gap-3 md:grid-cols-2 lg:grid-cols-4"
      resetOnSuccess
      onSukses={() => {
        setJenisId(0);
        setPendingin(false);
        setTimbulan("5");
        setTgl(defaultTanggal);
      }}
    >
      <Field label="Jenis limbah" htmlFor="jenisLimbahId" className="md:col-span-2">
        <Select id="jenisLimbahId" name="jenisLimbahId" required value={jenisId || ""} onChange={(e) => setJenisId(Number(e.target.value))}>
          <option value="">— pilih jenis limbah —</option>
          {jenis.map((x) => (
            <option key={x.id} value={x.id}>
              {x.kode} · {x.nama} (kat. {x.kategori})
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Berat (kg)" htmlFor="beratKg">
        <Input id="beratKg" name="beratKg" type="number" step="0.1" min="0.1" required placeholder="mis. 250" />
      </Field>
      <Field label="Tanggal & jam dihasilkan" htmlFor="tanggalDihasilkan">
        <Input id="tanggalDihasilkan" name="tanggalDihasilkan" type="datetime-local" required value={tgl} onChange={(e) => setTgl(e.target.value)} />
      </Field>
      <Field label="Jumlah kemasan" htmlFor="jumlahKemasan">
        <Input id="jumlahKemasan" name="jumlahKemasan" type="number" min="1" step="1" defaultValue="1" required />
      </Field>
      <Field label="Jenis kemasan" htmlFor="jenisKemasan">
        <Select id="jenisKemasan" name="jenisKemasan" required>
          {JENIS_KEMASAN.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </Select>
      </Field>
      <Field label="Timbulan harian (kg/hari)" htmlFor="timbulanHarianKg" hint="Menentukan batas simpan (≥ 50 kg/hari → 90 hari)">
        <Input id="timbulanHarianKg" name="timbulanHarianKg" type="number" step="0.1" min="0" required value={timbulan} onChange={(e) => setTimbulan(e.target.value)} />
      </Field>
      <div className="flex items-end pb-1">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" name="disimpanDiPendingin" checked={pendingin} onChange={(e) => setPendingin(e.target.checked)} className="size-4 accent-teal-700" />
          <Snowflake className="size-4 text-sky-600" /> Disimpan di pendingin ≤ 0°C
        </label>
      </div>
      <Field label="Catatan (opsional)" htmlFor="catatan" className="md:col-span-2 lg:col-span-3">
        <Textarea id="catatan" name="catatan" rows={1} placeholder="mis. lokasi rak TPS" />
      </Field>
      <div className="flex items-end">
        <SubmitButton className="w-full">
          <Plus /> Simpan stok
        </SubmitButton>
      </div>
      <div className="md:col-span-2 lg:col-span-4">
        <div className="flex items-start gap-2 rounded-md border border-primary-100 bg-primary-50 px-3 py-2 text-sm text-primary-900">
          <Info className="mt-0.5 size-4 shrink-0" />
          {pratinjau ? (
            <span>
              Batas simpan otomatis: <b>{pratinjau.hari} hari</b> — {pratinjau.aturan.kondisi} ({pratinjau.aturan.rujukan}). Jatuh tempo{" "}
              <b>{pratinjau.batas.toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "long", timeStyle: "short" })} WIB</b>.
            </span>
          ) : (
            <span>Pilih jenis limbah dan tanggal untuk melihat batas simpan otomatis.</span>
          )}
        </div>
      </div>
    </ActionForm>
  );
}
