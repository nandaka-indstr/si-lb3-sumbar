import { Biohazard, Bomb, Droplets, Flame, Skull, Zap } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui";
import {
  LABEL_HASIL,
  LABEL_KARAKTERISTIK,
  LABEL_STATUS,
  LABEL_STATUS_BATCH,
  LABEL_STATUS_KENDARAAN,
  LABEL_STATUS_MANIFES,
  parseJsonArray,
  type Karakteristik,
  type StatusManifes,
  type StatusPermintaan,
} from "@/lib/domain/konstanta";
import type { LevelMasaSimpan } from "@/lib/domain/masaSimpan";
import { cn } from "@/lib/utils";

const KAR_STYLE: Record<Karakteristik, { cls: string; Icon: typeof Flame }> = {
  MUDAH_MELEDAK: { cls: "bg-orange-100 text-orange-800 border-orange-300", Icon: Bomb },
  MUDAH_MENYALA: { cls: "bg-red-100 text-red-800 border-red-300", Icon: Flame },
  REAKTIF: { cls: "bg-yellow-100 text-yellow-800 border-yellow-300", Icon: Zap },
  INFEKSIUS: { cls: "bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300", Icon: Biohazard },
  KOROSIF: { cls: "bg-indigo-100 text-indigo-800 border-indigo-300", Icon: Droplets },
  BERACUN: { cls: "bg-slate-800 text-white border-slate-800", Icon: Skull },
};

export function KarakteristikBadge({ k }: { k: Karakteristik }) {
  const s = KAR_STYLE[k];
  if (!s) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium", s.cls)}>
      <s.Icon className="size-3" />
      {LABEL_KARAKTERISTIK[k]}
    </span>
  );
}

export function DaftarKarakteristik({ json }: { json: string }) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {parseJsonArray<Karakteristik>(json).map((k) => (
        <KarakteristikBadge key={k} k={k} />
      ))}
    </span>
  );
}

const STATUS_VARIANT: Record<StatusPermintaan, BadgeVariant> = {
  DIAJUKAN: "blue",
  DITERIMA: "purple",
  DITOLAK: "red",
  DIBATALKAN: "gray",
  DIJADWALKAN: "default",
  DIJEMPUT: "orange",
  DALAM_PERJALANAN: "yellow",
  TIBA_DI_FASILITAS: "orange",
  DIVERIFIKASI: "green",
  TIDAK_SESUAI: "red",
  SELESAI: "dark",
};
export function StatusBadge({ status }: { status: string }) {
  return <Badge variant={STATUS_VARIANT[status as StatusPermintaan] ?? "gray"}>{LABEL_STATUS[status as StatusPermintaan] ?? status}</Badge>;
}

const MANIFES_VARIANT: Record<StatusManifes, BadgeVariant> = {
  DRAFT: "gray",
  MENUNGGU_PERSETUJUAN_PENGIRIM: "yellow",
  DISETUJUI_PENGIRIM: "blue",
  DITERIMA_PENERIMA: "green",
  DITOLAK_PENERIMA: "red",
};
export function StatusManifesBadge({ status }: { status: string }) {
  return <Badge variant={MANIFES_VARIANT[status as StatusManifes] ?? "gray"}>{LABEL_STATUS_MANIFES[status as StatusManifes] ?? status}</Badge>;
}

export function HasilBadge({ hasil }: { hasil: string }) {
  const v: BadgeVariant = hasil === "SESUAI" ? "green" : hasil === "SESUAI_DENGAN_CATATAN" ? "yellow" : "red";
  return <Badge variant={v}>{LABEL_HASIL[hasil] ?? hasil}</Badge>;
}

export function StatusBatchBadge({ status }: { status: string }) {
  const v: BadgeVariant = status === "SELESAI" ? "dark" : status === "DIPROSES" ? "blue" : "yellow";
  return <Badge variant={v}>{LABEL_STATUS_BATCH[status] ?? status}</Badge>;
}

export function StatusKendaraanBadge({ status }: { status: string }) {
  const v: BadgeVariant = status === "SIAGA" ? "green" : status === "DALAM_PERJALANAN" ? "yellow" : status === "TIBA" ? "blue" : "gray";
  return <Badge variant={v}>{LABEL_STATUS_KENDARAAN[status] ?? status}</Badge>;
}

export const WARNA_LEVEL: Record<LevelMasaSimpan, { bar: string; badge: BadgeVariant; label: string }> = {
  HIJAU: { bar: "bg-emerald-500", badge: "green", label: "Aman" },
  KUNING: { bar: "bg-amber-400", badge: "yellow", label: "Perhatian" },
  MERAH: { bar: "bg-red-500", badge: "red", label: "Segera" },
  LEWAT: { bar: "bg-slate-800", badge: "dark", label: "Lewat batas" },
};

export function DokumenBadge({ status, sisaHari }: { status: "BERLAKU" | "SEGERA" | "KEDALUWARSA"; sisaHari: number }) {
  if (status === "KEDALUWARSA") return <Badge variant="red">Kedaluwarsa</Badge>;
  if (status === "SEGERA") return <Badge variant="yellow">{sisaHari} hari lagi</Badge>;
  return <Badge variant="green">Berlaku</Badge>;
}

export function KodeLimbah({ kode, nama }: { kode: string; nama?: string }) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-slate-700">{kode}</span>
      {nama ? <span>{nama}</span> : null}
    </span>
  );
}
