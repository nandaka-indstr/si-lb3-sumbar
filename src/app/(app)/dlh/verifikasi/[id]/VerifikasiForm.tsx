"use client";

import { useMemo, useState } from "react";
import { ClipboardCheck, TriangleExclamationPoint } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { Field, Input, Select, Textarea } from "@/components/ui";
import { HasilBadge } from "@/components/badges";
import { simpanVerifikasi } from "@/app/actions/dlh";
import { tentukanHasilVerifikasi } from "@/lib/domain/verifikasi";
import { KONDISI_KEMASAN, LABEL_KONDISI, type KondisiKemasan } from "@/lib/domain/konstanta";

type Area = { nama: string; kelompok: string; kapasitasKg: number; terpakai: number };
const pct = (n: number) => `${n.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

export function VerifikasiForm({
  id,
  beratPermintaan,
  beratManifes,
  beratAwal,
  kemasanDokumen,
  kemasanAwal,
  kondisiAwal,
  porsiKelompok,
  area,
}: {
  id: number;
  beratPermintaan: number;
  beratManifes: number;
  beratAwal: number;
  kemasanDokumen: number;
  kemasanAwal: number;
  kondisiAwal: KondisiKemasan;
  porsiKelompok: Record<string, number>; // proporsi 0..1 per kelompok
  area: Area[];
}) {
  const [jenis, setJenis] = useState(true);
  const [kar, setKar] = useState(true);
  const [b, setB] = useState(String(beratAwal));
  const [kem, setKem] = useState(String(kemasanAwal));
  const [kondisi, setKondisi] = useState<KondisiKemasan>(kondisiAwal);
  const pratinjau = useMemo(
    () =>
      tentukanHasilVerifikasi({
        jenisSesuai: jenis,
        karakteristikSesuai: kar,
        beratPermintaanKg: beratPermintaan,
        beratManifesKg: beratManifes,
        beratAktualKg: Number(b) || 0,
        jumlahKemasanDokumen: kemasanDokumen,
        jumlahKemasanAktual: Number(kem) || 0,
        kondisiKemasan: kondisi,
      }),
    [jenis, kar, b, kem, kondisi, beratPermintaan, beratManifes, kemasanDokumen],
  );
  const dampak = Object.entries(porsiKelompok).map(([kel, porsi]) => {
    const a = area.find((x) => x.kelompok === kel);
    const tambah = (Number(b) || 0) * porsi;
    const setelah = a ? ((a.terpakai + tambah) / a.kapasitasKg) * 100 : 0;
    return { kel, a, tambah, setelah };
  });
  const melebihi = dampak.some((d) => d.setelah > 100);

  return (
    <ActionForm action={simpanVerifikasi} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="flex items-center gap-2 rounded-md border p-2 text-sm">
          <input type="checkbox" name="jenisSesuai" checked={jenis} onChange={(e) => setJenis(e.target.checked)} className="size-4 accent-teal-700" />
          Jenis limbah (kode) sesuai dokumen
        </label>
        <label className="flex items-center gap-2 rounded-md border p-2 text-sm">
          <input type="checkbox" name="karakteristikSesuai" checked={kar} onChange={(e) => setKar(e.target.checked)} className="size-4 accent-teal-700" />
          Karakteristik sesuai dokumen
        </label>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Berat aktual (kg)" htmlFor="b">
          <Input id="b" name="beratAktualKg" type="number" step="0.1" min="0.1" value={b} onChange={(e) => setB(e.target.value)} required />
        </Field>
        <Field label="Jumlah kemasan aktual" htmlFor="k">
          <Input id="k" name="jumlahKemasanAktual" type="number" min="0" value={kem} onChange={(e) => setKem(e.target.value)} required />
        </Field>
        <Field label="Kondisi kemasan" htmlFor="kk">
          <Select id="kk" name="kondisiKemasan" value={kondisi} onChange={(e) => setKondisi(e.target.value as KondisiKemasan)}>
            {KONDISI_KEMASAN.map((k) => (
              <option key={k} value={k}>
                {LABEL_KONDISI[k]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <div className="rounded-lg border bg-muted/40 p-3 text-sm">
        <div className="mb-1 flex items-center gap-2">
          Pratinjau hasil: <HasilBadge hasil={pratinjau.hasil} />
        </div>
        <p className="text-xs text-muted-foreground">
          Selisih vs permintaan {pct(pratinjau.selisihVsPermintaan)} · vs manifes {pct(pratinjau.selisihVsManifes)} · dipakai {pct(pratinjau.selisihPersen)}
        </p>
        <ul className="mt-1 list-disc pl-5 text-xs">
          {pratinjau.alasan.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </div>
      {pratinjau.hasil !== "TIDAK_SESUAI" ? (
        <div className="rounded-lg border p-3 text-sm">
          <p className="mb-1 font-medium">Dampak ke kapasitas area penyimpanan</p>
          <ul className="space-y-0.5 text-xs">
            {dampak.map((d) => (
              <li key={d.kel} className={d.setelah > 100 ? "font-semibold text-red-700" : d.setelah >= 80 ? "text-amber-700" : ""}>
                {d.a?.nama ?? d.kel}: +{Math.round(d.tambah).toLocaleString("id-ID")} kg → {pct(d.setelah)}
              </li>
            ))}
          </ul>
          {melebihi ? (
            <label className="mt-2 flex items-center gap-2 text-xs font-medium text-red-800">
              <TriangleExclamationPoint className="size-4" />
              <input type="checkbox" name="konfirmasiKapasitas" className="accent-red-600" /> Penerimaan melebihi kapasitas area — konfirmasi tetap terima
            </label>
          ) : null}
        </div>
      ) : null}
      <Field label="Catatan verifikasi" htmlFor="c">
        <Textarea id="c" name="catatan" rows={2} placeholder={pratinjau.hasil === "TIDAK_SESUAI" ? "Tindak lanjut yang diperlukan…" : "opsional"} />
      </Field>
      <SubmitButton variant={pratinjau.hasil === "TIDAK_SESUAI" ? "destructive" : "default"} className="sm:self-start">
        <ClipboardCheck /> Simpan hasil verifikasi
      </SubmitButton>
    </ActionForm>
  );
}
