import { Field, Input, Select } from "@/components/ui";
import { parseJsonArray } from "@/lib/domain/konstanta";
import { JENIS_KEGIATAN, KATEGORI_LIMBAH, LABEL_KATEGORI, LABEL_KEGIATAN } from "@/lib/domain/sertifikasi";
import { hariKey } from "@/lib/waktu";

type Awal = { nomor: string; jenisKegiatan: string; kategoriLimbah: string; penerbit: string; tanggalTerbit: Date; berlakuSampai: Date; dokumenNama?: string | null };

/** Field form sertifikasi. `prefix` dipakai di form pendaftaran (mis. "sert_"). */
export function SertifikasiFields({ prefix = "", awal, dokumenWajib = true }: { prefix?: string; awal?: Awal; dokumenWajib?: boolean }) {
  const id = (n: string) => `${prefix}${n}`;
  const kat = awal ? parseJsonArray(awal.kategoriLimbah) : [];
  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Nomor izin/sertifikat" htmlFor={id("nomor")}>
          <Input id={id("nomor")} name={id("nomor")} defaultValue={awal?.nomor} placeholder="mis. 123/IZIN-B3/2026" required maxLength={80} />
        </Field>
        <Field label="Jenis kegiatan" htmlFor={id("jenisKegiatan")}>
          <Select id={id("jenisKegiatan")} name={id("jenisKegiatan")} defaultValue={awal?.jenisKegiatan ?? "PENGANGKUTAN"} required>
            {JENIS_KEGIATAN.map((k) => (
              <option key={k} value={k}>
                {LABEL_KEGIATAN[k]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Instansi penerbit" htmlFor={id("penerbit")} className="sm:col-span-2">
          <Input id={id("penerbit")} name={id("penerbit")} defaultValue={awal?.penerbit} placeholder="Nama instansi yang menerbitkan izin" required maxLength={120} />
        </Field>
        <Field label="Tanggal terbit" htmlFor={id("tanggalTerbit")}>
          <Input id={id("tanggalTerbit")} name={id("tanggalTerbit")} type="date" defaultValue={awal ? hariKey(awal.tanggalTerbit) : ""} required />
        </Field>
        <Field label="Berlaku sampai" htmlFor={id("berlakuSampai")}>
          <Input id={id("berlakuSampai")} name={id("berlakuSampai")} type="date" defaultValue={awal ? hariKey(awal.berlakuSampai) : ""} required />
        </Field>
      </div>
      <fieldset>
        <legend className="mb-2 text-sm font-semibold text-slate-700">Kategori limbah yang dicakup (boleh lebih dari satu)</legend>
        <div className="grid gap-1.5 sm:grid-cols-2">
          {KATEGORI_LIMBAH.map((k) => (
            <label key={k} className="flex cursor-pointer items-center gap-2 rounded-xl border bg-white/80 px-3 py-2 text-sm hover:bg-muted has-[:checked]:border-primary has-[:checked]:bg-primary-50">
              <input type="checkbox" name={id("kategoriLimbah")} value={k} defaultChecked={kat.includes(k)} className="accent-teal-700" />
              {LABEL_KATEGORI[k]}
            </label>
          ))}
        </div>
      </fieldset>
      <Field
        label={dokumenWajib ? "Dokumen pendukung (PDF/JPG/PNG, maks 2 MB)" : "Ganti dokumen pendukung (opsional, PDF/JPG/PNG, maks 2 MB)"}
        htmlFor={id("dokumen")}
        hint={awal?.dokumenNama ? `Dokumen saat ini: ${awal.dokumenNama}` : "Unggah salinan/foto izin atau sertifikat."}
      >
        <Input id={id("dokumen")} name={id("dokumen")} type="file" accept="application/pdf,image/jpeg,image/png" required={dokumenWajib} className="h-auto py-2" />
      </Field>
    </div>
  );
}
