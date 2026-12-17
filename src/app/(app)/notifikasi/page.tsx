import Link from "next/link";
import { Bell, CheckCheck, ExternalLink } from "lucide-react";
import { wajibSesi } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LABEL_TIPE_NOTIFIKASI, TIPE_NOTIFIKASI, type TipeNotifikasi } from "@/lib/domain/konstanta";
import { Badge, Button, Card, EmptyState, PageHeader, type BadgeVariant } from "@/components/ui";
import { Toolbar } from "@/components/table/Toolbar";
import { Pagination } from "@/components/table/Pagination";
import { paginasi, str } from "@/lib/utils";
import { relatif, tanggalWaktu } from "@/lib/format";
import { tandaiDibaca, tandaiSemuaDibaca } from "@/app/actions/notifikasi";

export const metadata = { title: "Notifikasi" };

const WARNA: Record<TipeNotifikasi, BadgeVariant> = {
  SERTIFIKASI: "green",
  JADWAL_PENJEMPUTAN: "blue",
  KETERLAMBATAN: "orange",
  KETIDAKSESUAIAN_DATA: "red",
  STATUS_DOKUMEN: "default",
  BATAS_SIMPAN: "yellow",
  PERMINTAAN_BARU: "purple",
  DOKUMEN_PERSONEL: "yellow",
  KAPASITAS_FASILITAS: "red",
  PENGINGAT_KEPATUHAN: "orange",
};

export default async function NotifikasiPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sesi = await wajibSesi();
  const sp = await searchParams;
  const tipe = str(sp.tipe);
  const status = str(sp.status);
  const q = str(sp.q).toLowerCase();
  const semua = await prisma.notifikasi.findMany({
    where: { userId: sesi.userId, ...(tipe ? { tipe } : {}), ...(status === "belum" ? { dibaca: false } : status === "sudah" ? { dibaca: true } : {}) },
    orderBy: { createdAt: "desc" },
  });
  const filtered = q ? semua.filter((n) => (n.judul + " " + n.pesan).toLowerCase().includes(q)) : semua;
  const pg = paginasi(filtered, Number(str(sp.hal)) || 1, 15);
  const belum = semua.filter((n) => !n.dibaca).length;

  return (
    <div>
      <PageHeader
        judul="Notifikasi"
        kode={sesi.peran === "PENGHASIL" ? "P6" : undefined}
        deskripsi={`${belum} belum dibaca. Notifikasi berbasis waktu diperiksa otomatis setiap 60 detik.`}
        aksi={
          <form action={tandaiSemuaDibaca}>
            <Button variant="outline" size="sm">
              <CheckCheck /> Tandai semua dibaca
            </Button>
          </form>
        }
      />
      <Toolbar
        placeholder="Cari notifikasi…"
        filters={[
          { name: "tipe", label: "Tipe", options: TIPE_NOTIFIKASI.map((t) => ({ value: t, label: LABEL_TIPE_NOTIFIKASI[t] })) },
          { name: "status", label: "Status", options: [{ value: "belum", label: "Belum dibaca" }, { value: "sudah", label: "Sudah dibaca" }] },
        ]}
      />
      <Card>
        {pg.rows.length === 0 ? (
          <div className="p-4">
            <EmptyState icon={<Bell />} judul="Tidak ada notifikasi" deskripsi="Notifikasi akan muncul di sini ketika ada jadwal, perubahan status dokumen, atau pengingat." />
          </div>
        ) : (
          <ul className="divide-y">
            {pg.rows.map((n) => (
              <li key={n.id} className={n.dibaca ? "px-4 py-3" : "bg-primary-50/60 px-4 py-3"}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!n.dibaca ? <span className="size-2 rounded-full bg-red-500" aria-label="belum dibaca" /> : null}
                      <Badge variant={WARNA[n.tipe as TipeNotifikasi] ?? "gray"}>{LABEL_TIPE_NOTIFIKASI[n.tipe as TipeNotifikasi] ?? n.tipe}</Badge>
                      <p className="font-medium">{n.judul}</p>
                    </div>
                    <p className="mt-1 text-sm text-slate-700">{n.pesan}</p>
                    <p className="mt-1 text-xs text-muted-foreground" title={tanggalWaktu(n.createdAt)}>
                      {relatif(n.createdAt)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    {n.link ? (
                      <Link href={`/api/notifikasi/${n.id}/buka`} prefetch={false} className="inline-flex h-8 items-center gap-1 rounded-md border bg-white px-3 text-xs hover:bg-muted">
                        <ExternalLink className="size-3" /> Buka
                      </Link>
                    ) : null}
                    {!n.dibaca ? (
                      <form action={tandaiDibaca}>
                        <input type="hidden" name="id" value={n.id} />
                        <Button size="sm" variant="ghost">
                          Tandai dibaca
                        </Button>
                      </form>
                    ) : null}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <Pagination {...pg} basePath="/notifikasi" params={sp} />
      </Card>
    </div>
  );
}
