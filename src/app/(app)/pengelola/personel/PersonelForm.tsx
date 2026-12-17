"use client";

import { Save } from "lucide-react";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { Field, Input, Select } from "@/components/ui";
import { simpanPersonel } from "@/app/actions/pengelola";

type P = { id: number; nama: string; nik: string; jenis: string; noHp: string; aktif: boolean };

export function PersonelForm({ p }: { p?: P }) {
  return (
    <ActionForm action={simpanPersonel} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6" resetOnSuccess={!p}>
      {p ? <input type="hidden" name="id" value={p.id} /> : null}
      <Field label="Nama lengkap" htmlFor="nama" className="lg:col-span-2">
        <Input id="nama" name="nama" defaultValue={p?.nama} required />
      </Field>
      <Field label="NIK (16 digit, dummy)" htmlFor="nik">
        <Input id="nik" name="nik" defaultValue={p?.nik} inputMode="numeric" maxLength={16} required />
      </Field>
      <Field label="Jenis" htmlFor="jenis">
        <Select id="jenis" name="jenis" defaultValue={p?.jenis ?? "PENGEMUDI"}>
          <option value="PENGEMUDI">Pengemudi</option>
          <option value="PETUGAS">Petugas</option>
        </Select>
      </Field>
      <Field label="No. HP" htmlFor="noHp">
        <Input id="noHp" name="noHp" defaultValue={p?.noHp} placeholder="08…" required />
      </Field>
      <div className="flex items-end gap-3">
        <label className="flex items-center gap-2 pb-2 text-sm">
          <input type="checkbox" name="aktif" defaultChecked={p ? p.aktif : true} className="accent-teal-700" /> Aktif
        </label>
        <SubmitButton className="flex-1">
          <Save /> {p ? "Simpan" : "Tambah"}
        </SubmitButton>
      </div>
    </ActionForm>
  );
}
