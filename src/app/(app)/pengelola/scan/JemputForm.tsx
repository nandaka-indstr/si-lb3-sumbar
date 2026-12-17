"use client";

import { useState } from "react";
import { PackageCheck } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { Field, Input, Select, Textarea } from "@/components/ui";
import { konfirmasiPenjemputan } from "@/app/actions/pengelola";
import { KONDISI_KEMASAN, LABEL_KONDISI } from "@/lib/domain/konstanta";

export function JemputForm({ token, beratDiminta, kemasanDiminta }: { token: string; beratDiminta: number; kemasanDiminta: number }) {
  const [b, setB] = useState(String(beratDiminta));
  const sel = beratDiminta > 0 ? ((Number(b) - beratDiminta) / beratDiminta) * 100 : 0;
  return (
    <ActionForm action={konfirmasiPenjemputan} className="flex flex-col gap-3">
      <input type="hidden" name="token" value={token} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Berat timbang aktual (kg)" htmlFor="b" hint={Number(b) > 0 ? <span className={Math.abs(sel) > 5 ? "font-semibold text-red-700" : ""}>Selisih {sel >= 0 ? "+" : ""}{sel.toFixed(1)}% vs permintaan{Math.abs(sel) > 5 ? " (> 5% → notifikasi ketidaksesuaian)" : ""}</span> : null}>
          <Input id="b" name="beratTerukurKg" type="number" step="0.1" min="0.1" value={b} onChange={(e) => setB(e.target.value)} required />
        </Field>
        <Field label="Jumlah kemasan" htmlFor="jk">
          <Input id="jk" name="jumlahKemasan" type="number" min="1" defaultValue={kemasanDiminta} required />
        </Field>
        <Field label="Kondisi kemasan" htmlFor="kk">
          <Select id="kk" name="kondisiKemasan" defaultValue="BAIK">
            {KONDISI_KEMASAN.map((k) => (
              <option key={k} value={k}>
                {LABEL_KONDISI[k]}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Catatan (opsional)" htmlFor="cat">
        <Textarea id="cat" name="catatan" rows={2} />
      </Field>
      <Field label="Foto muatan (opsional, JPG/PNG ≤ 2 MB)" htmlFor="foto">
        <Input id="foto" name="foto" type="file" accept="image/jpeg,image/png" capture="environment" />
      </Field>
      <SubmitButton className="sm:self-start">
        <PackageCheck /> Konfirmasi serah terima #1
      </SubmitButton>
    </ActionForm>
  );
}
