"use client";

import { PackageCheck } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { Field, Input, Select, Textarea } from "@/components/ui";
import { konfirmasiPenerimaan } from "@/app/actions/dlh";
import { KONDISI_KEMASAN, LABEL_KONDISI } from "@/lib/domain/konstanta";

export function TerimaForm({ token, berat, kemasan }: { token: string; berat: number; kemasan: number }) {
  return (
    <ActionForm action={konfirmasiPenerimaan} className="flex flex-col gap-3">
      <input type="hidden" name="token" value={token} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Berat timbang di fasilitas (kg)" htmlFor="b">
          <Input id="b" name="beratTerukurKg" type="number" step="0.1" min="0.1" defaultValue={berat} required />
        </Field>
        <Field label="Jumlah kemasan diterima" htmlFor="jk">
          <Input id="jk" name="jumlahKemasan" type="number" min="1" defaultValue={kemasan} required />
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
      <Field label="Catatan (opsional)" htmlFor="c">
        <Textarea id="c" name="catatan" rows={2} />
      </Field>
      <Field label="Foto kedatangan (opsional)" htmlFor="f">
        <Input id="f" name="foto" type="file" accept="image/jpeg,image/png" capture="environment" />
      </Field>
      <SubmitButton className="sm:self-start">
        <PackageCheck /> Konfirmasi serah terima #2 & lanjut verifikasi
      </SubmitButton>
    </ActionForm>
  );
}
