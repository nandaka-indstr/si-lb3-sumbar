import { BadgeCheck } from "lucide-react";
import { Badge } from "@/components/ui";
import { parseJsonArray } from "@/lib/domain/konstanta";
import {
  LABEL_KATEGORI,
  LABEL_KEGIATAN,
  LABEL_STATUS_SERTIFIKASI,
  statusEfektif,
  WARNA_STATUS_SERTIFIKASI,
  type JenisKegiatan,
  type KategoriLimbah,
} from "@/lib/domain/sertifikasi";

export function BadgeStatusSertifikasi({ s }: { s: { status: string; berlakuSampai: Date } }) {
  const st = statusEfektif(s);
  return <Badge variant={WARNA_STATUS_SERTIFIKASI[st]}>{LABEL_STATUS_SERTIFIKASI[st]}</Badge>;
}

export function BadgeTersertifikasi({ kecil }: { kecil?: boolean }) {
  return (
    <Badge variant="green" className={kecil ? "px-1.5 py-0 text-[10px]" : undefined}>
      <BadgeCheck /> Tersertifikasi
    </Badge>
  );
}

export function DaftarKategori({ json, list }: { json?: string; list?: string[] }) {
  const kat = list ?? parseJsonArray<KategoriLimbah>(json);
  return (
    <span className="flex flex-wrap gap-1">
      {kat.map((k) => (
        <Badge key={k} variant="blue">
          {LABEL_KATEGORI[k as KategoriLimbah] ?? k}
        </Badge>
      ))}
    </span>
  );
}

export function labelKegiatan(list: string[]) {
  return list.map((k) => LABEL_KEGIATAN[k as JenisKegiatan] ?? k).join(", ");
}

export function BadgeContoh() {
  return <Badge variant="orange">Data contoh</Badge>;
}
