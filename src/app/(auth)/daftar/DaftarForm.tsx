"use client";

import { useActionState, useState, useTransition } from "react";
import Link from "next/link";
import { Building2, Factory, LoaderCircle, Truck, UserPlus } from "lucide-react";
import { daftarAction } from "@/app/actions/daftar";
import { PesanAksi } from "@/components/ActionForm";
import { Button, Field, Input, Select, Textarea } from "@/components/ui";
import { PilihLokasi } from "@/components/map/PilihLokasi";
import { SertifikasiFields } from "@/components/SertifikasiFields";
import { LABEL_TIPE_PENGHASIL, TIPE_PENGHASIL } from "@/lib/domain/konstanta";
import { JENIS_KEGIATAN, LABEL_KEGIATAN } from "@/lib/domain/sertifikasi";
import { cn } from "@/lib/utils";

type Wilayah = { id: number; nama: string; lat: number; lng: number };

function Bagian({ no, judul, children }: { no: number; judul: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-3xl border border-white/80 bg-white/70 p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-base font-bold">
        <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 text-xs text-white">{no}</span>
        {judul}
      </h2>
      {children}
    </section>
  );
}

export function DaftarForm({ wilayah, awal }: { wilayah: Wilayah[]; awal?: "PENGHASIL" | "PENGELOLA" }) {
  const [state, action, pending] = useActionState(daftarAction, null);
  const [, startTransition] = useTransition();
  const [peran, setPeran] = useState<"PENGHASIL" | "PENGELOLA">(awal ?? "PENGHASIL");
  const [wilayahId, setWilayahId] = useState<number>(0);
  const w = wilayah.find((x) => x.id === wilayahId);
  const pengelola = peran === "PENGELOLA";

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        // Kirim manual agar isian tidak dikosongkan React bila validasi server gagal.
        e.preventDefault();
        if (pending) return;
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
    >
      <input type="hidden" name="peran" value={peran} />
      <div className="grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Jenis akun">
        {(
          [
            ["PENGHASIL", "Penghasil Limbah B3", "Rumah sakit, puskesmas, klinik, laboratorium, industri, bengkel, dll.", Factory],
            ["PENGELOLA", "Pengelola/Pengangkut Limbah B3", "Perusahaan berizin yang mengangkut, mengumpulkan, atau mengolah limbah B3.", Truck],
          ] as const
        ).map(([val, judul, desk, Icon]) => (
          <button
            key={val}
            type="button"
            role="radio"
            aria-checked={peran === val}
            onClick={() => setPeran(val)}
            className={cn(
              "flex items-start gap-3 rounded-3xl border-2 p-4 text-left transition",
              peran === val ? "border-teal-500 bg-emerald-50/80 shadow-md shadow-emerald-500/10" : "border-transparent bg-white/70 ring-1 ring-border hover:bg-white",
            )}
          >
            <span className={cn("rounded-2xl p-2.5", peran === val ? "bg-gradient-to-br from-emerald-400 to-teal-600 text-white" : "bg-slate-100 text-teal-700")}>
              <Icon className="size-5" />
            </span>
            <span>
              <span className="block font-bold">{judul}</span>
              <span className="block text-xs text-muted-foreground">{desk}</span>
            </span>
          </button>
        ))}
      </div>

      <Bagian no={1} judul={pengelola ? "Data perusahaan" : "Data instansi/usaha"}>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label={pengelola ? "Nama perusahaan" : "Nama instansi/usaha"} htmlFor="nama" className="sm:col-span-2">
            <Input id="nama" name="nama" required minLength={3} maxLength={120} placeholder={pengelola ? "mis. PT Angkut Limbah Sejahtera" : "mis. Klinik Sehat Bersama"} />
          </Field>
          {pengelola ? (
            <fieldset className="sm:col-span-2">
              <legend className="mb-2 text-sm font-semibold text-slate-700">Jenis kegiatan (boleh lebih dari satu)</legend>
              <div className="flex flex-wrap gap-2">
                {JENIS_KEGIATAN.map((k) => (
                  <label key={k} className="flex cursor-pointer items-center gap-2 rounded-full border bg-white/80 px-3.5 py-2 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary-50">
                    <input type="checkbox" name="jenisKegiatan" value={k} defaultChecked={k === "PENGANGKUTAN"} className="accent-teal-700" />
                    {LABEL_KEGIATAN[k]}
                  </label>
                ))}
              </div>
            </fieldset>
          ) : (
            <>
              <Field label="Jenis instansi/usaha" htmlFor="tipe">
                <Select id="tipe" name="tipe" required defaultValue="">
                  <option value="" disabled>
                    Pilih jenis…
                  </option>
                  {TIPE_PENGHASIL.map((t) => (
                    <option key={t} value={t}>
                      {LABEL_TIPE_PENGHASIL[t]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Bidang usaha (opsional)" htmlFor="sektor">
                <Input id="sektor" name="sektor" maxLength={80} placeholder="mis. Rumah sakit umum, bengkel motor" />
              </Field>
            </>
          )}
          <Field label="Alamat lengkap" htmlFor="alamat" className="sm:col-span-2">
            <Textarea id="alamat" name="alamat" required minLength={10} maxLength={250} placeholder="Jalan, nomor, kelurahan, kecamatan" />
          </Field>
          <Field label="Kabupaten/kota di Sumatera Barat" htmlFor="wilayahId" className="sm:col-span-2">
            <Select id="wilayahId" name="wilayahId" required value={wilayahId || ""} onChange={(e) => setWilayahId(Number(e.target.value))}>
              <option value="" disabled>
                Pilih kabupaten/kota…
              </option>
              {wilayah.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.nama}
                </option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <p className="mb-2 text-sm font-semibold text-slate-700">Titik lokasi di peta</p>
            <PilihLokasi pusat={w ? { lat: w.lat, lng: w.lng } : null} />
          </div>
        </div>
      </Bagian>

      <Bagian no={2} judul="Kontak & akun">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nama penanggung jawab" htmlFor="penanggungJawab">
            <Input id="penanggungJawab" name="penanggungJawab" required minLength={3} maxLength={80} autoComplete="name" />
          </Field>
          <Field label="Nomor telepon/WhatsApp" htmlFor="telepon">
            <Input id="telepon" name="telepon" type="tel" required inputMode="tel" autoComplete="tel" placeholder="081234567890" />
          </Field>
          <Field label="Email (dipakai untuk masuk)" htmlFor="email" className="sm:col-span-2">
            <Input id="email" name="email" type="email" required autoComplete="email" maxLength={120} />
          </Field>
          <Field label="Kata sandi" htmlFor="password" hint="Minimal 8 karakter, kombinasi huruf dan angka.">
            <Input id="password" name="password" type="password" required minLength={8} maxLength={72} autoComplete="new-password" />
          </Field>
          <Field label="Ulangi kata sandi" htmlFor="konfirmasi">
            <Input id="konfirmasi" name="konfirmasi" type="password" required minLength={8} maxLength={72} autoComplete="new-password" />
          </Field>
        </div>
      </Bagian>

      {pengelola ? (
        <Bagian no={3} judul="Sertifikasi/perizinan (wajib minimal satu)">
          <p className="-mt-2 text-sm text-muted-foreground">Sertifikasi akan diperiksa DLH. Perusahaan Anda baru tampil di pencarian penghasil setelah sertifikasi terverifikasi. Sertifikasi lain bisa ditambah setelah masuk.</p>
          <SertifikasiFields prefix="sert_" />
        </Bagian>
      ) : null}

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" name="setuju" value="ya" required className="mt-0.5 accent-teal-700" />
        <span>Saya menyatakan data yang diisi benar dan dapat dipertanggungjawabkan.</span>
      </label>

      <PesanAksi state={state} />
      <div className="flex flex-col-reverse items-center gap-3 sm:flex-row sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-semibold text-teal-700 hover:underline">
            Masuk
          </Link>
        </p>
        <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
          {pending ? <LoaderCircle className="animate-spin" /> : <UserPlus />} Daftar sebagai {pengelola ? "pengelola" : "penghasil"}
        </Button>
      </div>
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Building2 className="size-3.5" /> Akun DLH tidak dapat didaftarkan sendiri; akun DLH dibuat oleh administrator.
      </p>
    </form>
  );
}
