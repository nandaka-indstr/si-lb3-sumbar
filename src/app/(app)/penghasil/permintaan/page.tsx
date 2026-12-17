import Link from "next/link";
import { ClipboardList, Download, Plus } from "lucide-react";
import { wajibPenghasil } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { riwayatPermintaan } from "@/lib/server/riwayat";
import { Card, CardContent, CardHeader, CardTitle, EmptyState, LinkButton, PageHeader, Stat, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { StatusBadge } from "@/components/badges";
import { Toolbar } from "@/components/table/Toolbar";
import { Pagination } from "@/components/table/Pagination";
import { GrafikBatang } from "@/components/charts";
import { LABEL_STATUS, STATUS_PERMINTAAN } from "@/lib/domain/konstanta";
import { angka, berat, namaBulan, rupiah, tanggalPendek } from "@/lib/format";
import { bulanKey, duaBelasBulan } from "@/lib/waktu";
import { paginasi, str } from "@/lib/utils";

export const metadata = { title: "Riwayat Setoran" };

export default async function RiwayatPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { penghasilId } = await wajibPenghasil();
  const sp = await searchParams;
  const now = new Date();
  const [rows, jenis, pengelola] = await Promise.all([
    riwayatPermintaan({ penghasilId }, sp),
    prisma.jenisLimbah.findMany({ orderBy: { kode: "asc" } }),
    prisma.pengelola.findMany({ orderBy: { nama: "asc" }, select: { id: true, nama: true } }),
  ]);
  const pg = paginasi(rows, Number(str(sp.hal)) || 1, 12);
  const disetor = rows.filter((r) => r.status === "SELESAI" || r.status === "DIVERIFIKASI");
  const bulan = duaBelasBulan(now);
  const perBulan = bulan.map((b) => {
    const di = disetor.filter((r) => bulanKey(r.diajukanAt) === b);
    return { bulan: namaBulan(b), tonase: Math.round(di.reduce((a, r) => a + r.beratAkhir, 0)), biaya: Math.round(di.reduce((a, r) => a + r.estimasiBiaya, 0)) };
  });
  const tahunIni = String(new Date(now.getTime() + 7 * 3600_000).getUTCFullYear());
  const thn = disetor.filter((r) => bulanKey(r.diajukanAt).startsWith(tahunIni));
  const qs = new URLSearchParams(Object.entries(sp).filter(([k, v]) => typeof v === "string" && v && k !== "hal") as [string, string][]).toString();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        judul="Riwayat Setoran Limbah"
        kode="P3"
        deskripsi="Seluruh permintaan penjemputan beserta manifes, serah terima, verifikasi, biaya, dan status akhir pengelolaan."
        aksi={
          <>
            <a href={`/api/penghasil/riwayat.csv?${qs}`} className="inline-flex h-9 items-center gap-2 rounded-md border bg-white px-4 text-sm font-medium hover:bg-muted">
              <Download className="size-4" /> Ekspor CSV
            </a>
            <LinkButton href="/penghasil/permintaan/baru">
              <Plus /> Ajukan penjemputan
            </LinkButton>
          </>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={`Tonase disetor ${tahunIni}`} nilai={berat(thn.reduce((a, r) => a + r.beratAkhir, 0))} sub={`${thn.length} setoran`} />
        <Stat label={`Biaya ${tahunIni}`} nilai={rupiah(thn.reduce((a, r) => a + r.estimasiBiaya, 0))} />
        <Stat label="Tonase (filter aktif)" nilai={berat(disetor.reduce((a, r) => a + r.beratAkhir, 0))} sub={`${angka(disetor.length)} setoran terverifikasi`} />
        <Stat label="Permintaan aktif" nilai={rows.filter((r) => !["SELESAI", "DIVERIFIKASI", "DITOLAK", "DIBATALKAN", "TIDAK_SESUAI"].includes(r.status)).length} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Tonase per bulan</CardTitle>
          </CardHeader>
          <CardContent>
            <GrafikBatang data={perBulan} x="bulan" seri={[{ key: "tonase", label: "Tonase" }]} format="kg" tinggi={220} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Biaya per bulan</CardTitle>
          </CardHeader>
          <CardContent>
            <GrafikBatang data={perBulan} x="bulan" seri={[{ key: "biaya", label: "Biaya", warna: "#f59e0b" }]} format="rp" tinggi={220} />
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardContent className="p-0 pt-4">
          <div className="px-4">
            <Toolbar
              placeholder="Cari kode / manifes / pengelola…"
              filters={[
                { name: "status", label: "Status", options: STATUS_PERMINTAAN.map((s) => ({ value: s, label: LABEL_STATUS[s] })) },
                { name: "jenis", label: "Jenis", options: jenis.map((j) => ({ value: j.kode, label: j.kode })) },
                { name: "pengelola", label: "Pengelola", options: pengelola.map((p) => ({ value: String(p.id), label: p.nama })) },
              ]}
              tanggal={[
                { name: "dari", label: "Dari" },
                { name: "sampai", label: "s/d" },
              ]}
            />
          </div>
          {pg.rows.length === 0 ? (
            <div className="p-4">
              <EmptyState icon={<ClipboardList />} judul="Tidak ada data" deskripsi="Belum ada permintaan yang cocok dengan filter." />
            </div>
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Kode</TH>
                  <TH>Diajukan</TH>
                  <TH>Pengelola</TH>
                  <TH>Jenis</TH>
                  <TH className="text-right">Berat</TH>
                  <TH className="text-right">Biaya</TH>
                  <TH>Status</TH>
                  <TH>Status akhir</TH>
                </tr>
              </THead>
              <TBody>
                {pg.rows.map((r) => (
                  <TR key={r.id}>
                    <TD>
                      <Link href={`/penghasil/permintaan/${r.id}`} className="font-mono text-xs font-semibold text-primary hover:underline">
                        {r.kode}
                      </Link>
                      {r.manifes ? <p className="font-mono text-[11px] text-muted-foreground">{r.manifes.nomor}</p> : null}
                    </TD>
                    <TD className="whitespace-nowrap">{tanggalPendek(r.diajukanAt)}</TD>
                    <TD>{r.pengelola.nama}</TD>
                    <TD className="font-mono text-xs">{r.kodeJenis.join(", ")}</TD>
                    <TD className="text-right whitespace-nowrap">{berat(r.beratAkhir)}</TD>
                    <TD className="text-right whitespace-nowrap">{rupiah(r.estimasiBiaya)}</TD>
                    <TD>
                      <StatusBadge status={r.status} />
                    </TD>
                    <TD className="text-xs">{r.statusAkhir}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
          <Pagination {...pg} basePath="/penghasil/permintaan" params={sp} />
        </CardContent>
      </Card>
    </div>
  );
}
