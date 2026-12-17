import Link from "next/link";
import { ClipboardList, Inbox } from "lucide-react";
import { wajibPengelola } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { riwayatPermintaan } from "@/lib/server/riwayat";
import { Card, CardContent, CardHeader, CardTitle, EmptyState, PageHeader, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { KodeLimbah, StatusBadge } from "@/components/badges";
import { Toolbar } from "@/components/table/Toolbar";
import { Pagination } from "@/components/table/Pagination";
import { LABEL_STATUS, STATUS_PERMINTAAN } from "@/lib/domain/konstanta";
import { berat, relatif, rupiah, tanggal, tanggalPendek } from "@/lib/format";
import { cn, paginasi, str } from "@/lib/utils";
import { TerimaTolak } from "./TolakForm";

export const metadata = { title: "Order Masuk" };

const TAB = [
  { key: "", label: "Semua" },
  { key: "DIAJUKAN", label: "Masuk" },
  { key: "DITERIMA", label: "Diterima" },
  { key: "DIJADWALKAN", label: "Dijadwalkan" },
  { key: "DIJEMPUT", label: "Dijemput" },
  { key: "DALAM_PERJALANAN", label: "Dalam perjalanan" },
  { key: "TIBA_DI_FASILITAS", label: "Tiba" },
  { key: "SELESAI", label: "Selesai" },
];

export default async function OrderPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { pengelolaId } = await wajibPengelola();
  const sp = await searchParams;
  const [rows, inbox, penghasil, jenis] = await Promise.all([
    riwayatPermintaan({ pengelolaId }, sp),
    prisma.permintaan.findMany({ where: { pengelolaId, status: "DIAJUKAN" }, include: { penghasil: { include: { wilayah: true } }, items: { include: { jenisLimbah: true } } }, orderBy: { diajukanAt: "asc" } }),
    prisma.penghasil.findMany({ orderBy: { nama: "asc" }, select: { id: true, nama: true } }),
    prisma.jenisLimbah.findMany({ orderBy: { kode: "asc" } }),
  ]);
  const pg = paginasi(rows, Number(str(sp.hal)) || 1, 12);
  const statusAktif = str(sp.status);
  const hitung = await prisma.permintaan.groupBy({ by: ["status"], where: { pengelolaId }, _count: true });
  const jml = (s: string) => (s ? hitung.find((h) => h.status === s)?._count ?? 0 : hitung.reduce((a, h) => a + h._count, 0));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Manajemen Order" kode="K1" deskripsi="Inbox permintaan penjemputan, daftar order per status, dan detail order." />
      <Card className={inbox.length ? "border-blue-300" : ""}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Inbox className="size-4" /> Inbox permintaan baru ({inbox.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!inbox.length ? (
            <EmptyState judul="Tidak ada permintaan baru" deskripsi="Permintaan dari penghasil yang memilih perusahaan Anda akan muncul di sini." />
          ) : (
            <div className="grid gap-3 lg:grid-cols-2">
              {inbox.map((p) => (
                <div key={p.id} className="rounded-lg border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/pengelola/order/${p.id}`} className="font-mono text-xs font-semibold text-primary hover:underline">
                      {p.kode}
                    </Link>
                    <span className="text-xs text-muted-foreground">{relatif(p.diajukanAt)}</span>
                  </div>
                  <p className="mt-1 font-medium">{p.penghasil.nama}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.penghasil.wilayah.nama} · jarak {p.jarakKm} km · diminta {tanggal(p.tanggalDiminta)}
                  </p>
                  <ul className="mt-2 space-y-0.5 text-sm">
                    {p.items.map((i) => (
                      <li key={i.id} className="flex justify-between gap-2">
                        <KodeLimbah kode={i.jenisLimbah.kode} nama={i.jenisLimbah.nama} />
                        <span className="whitespace-nowrap">{berat(i.beratKgDiminta)}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-2 flex items-end justify-between gap-2 border-t pt-2">
                    <span className="text-sm">
                      Estimasi <b>{rupiah(p.estimasiBiaya)}</b>
                    </span>
                    <TerimaTolak id={p.id} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0 pt-3">
          <div className="flex flex-wrap gap-1 border-b px-3 pb-2">
            {TAB.map((t) => (
              <Link key={t.key} href={t.key ? `/pengelola/order?status=${t.key}` : "/pengelola/order"} className={cn("rounded-md px-3 py-1.5 text-sm", statusAktif === t.key ? "bg-primary text-white" : "hover:bg-muted")}>
                {t.label} <span className="text-xs opacity-75">({jml(t.key)})</span>
              </Link>
            ))}
          </div>
          <div className="px-4 pt-3">
            <Toolbar
              placeholder="Cari kode / penghasil…"
              filters={[
                { name: "status", label: "Status", options: STATUS_PERMINTAAN.map((s) => ({ value: s, label: LABEL_STATUS[s] })) },
                { name: "penghasil", label: "Penghasil", options: penghasil.map((p) => ({ value: String(p.id), label: p.nama })) },
                { name: "jenis", label: "Jenis", options: jenis.map((j) => ({ value: j.kode, label: j.kode })) },
              ]}
              tanggal={[
                { name: "dari", label: "Dari" },
                { name: "sampai", label: "s/d" },
              ]}
            />
          </div>
          {!pg.rows.length ? (
            <div className="p-4">
              <EmptyState icon={<ClipboardList />} judul="Tidak ada order" />
            </div>
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Kode</TH>
                  <TH>Diajukan</TH>
                  <TH>Penghasil</TH>
                  <TH>Jenis</TH>
                  <TH className="text-right">Berat</TH>
                  <TH className="text-right">Nilai</TH>
                  <TH>Status</TH>
                </tr>
              </THead>
              <TBody>
                {pg.rows.map((r) => (
                  <TR key={r.id}>
                    <TD>
                      <Link href={`/pengelola/order/${r.id}`} className="font-mono text-xs font-semibold text-primary hover:underline">
                        {r.kode}
                      </Link>
                    </TD>
                    <TD className="whitespace-nowrap">{tanggalPendek(r.diajukanAt)}</TD>
                    <TD>{r.penghasil.nama}</TD>
                    <TD className="font-mono text-xs">{r.kodeJenis.join(", ")}</TD>
                    <TD className="text-right whitespace-nowrap">{berat(r.beratAkhir)}</TD>
                    <TD className="text-right whitespace-nowrap">{rupiah(r.estimasiBiaya)}</TD>
                    <TD>
                      <StatusBadge status={r.status} />
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
          <Pagination {...pg} basePath="/pengelola/order" params={sp} />
        </CardContent>
      </Card>
    </div>
  );
}
