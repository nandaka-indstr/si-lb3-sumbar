import Link from "next/link";
import { FileText } from "lucide-react";
import { wajibDlh } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { Card, CardContent, EmptyState, PageHeader, Stat, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { StatusBatchBadge } from "@/components/badges";
import { Toolbar } from "@/components/table/Toolbar";
import { Pagination } from "@/components/table/Pagination";
import { LABEL_PROSES, LABEL_STATUS_BATCH, PROSES_PENGELOLAAN, STATUS_BATCH, parseJsonArray } from "@/lib/domain/konstanta";
import { berat, tanggalPendek } from "@/lib/format";
import { paginasi, str } from "@/lib/utils";
import { Flash } from "@/components/Flash";

export const metadata = { title: "Pencatatan Pengelolaan" };

export default async function BatchList({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await wajibDlh();
  const sp = await searchParams;
  const status = str(sp.status);
  const fas = Number(str(sp.fasilitas)) || undefined;
  const pm = Number(str(sp.permintaan)) || undefined;
  const proses = str(sp.proses);
  const [fasilitas, semua] = await Promise.all([
    prisma.fasilitas.findMany({ orderBy: { id: "asc" } }),
    prisma.batchPengelolaan.findMany({
      where: { ...(status ? { status } : {}), ...(fas ? { fasilitasId: fas } : {}), ...(pm ? { permintaanId: pm } : {}), ...(proses ? { proses } : {}) },
      include: { area: true, fasilitas: true, permintaan: { include: { penghasil: true } } },
      orderBy: [{ tanggalPenerimaan: "desc" }],
    }),
  ]);
  const q = str(sp.q).toLowerCase();
  const rows = q ? semua.filter((b) => `${b.kode} ${b.permintaan?.kode ?? ""} ${b.permintaan?.penghasil.nama ?? ""}`.toLowerCase().includes(q)) : semua;
  const pg = paginasi(rows, Number(str(sp.hal)) || 1, 15);
  const hitung = (s: string) => semua.filter((b) => b.status === s);
  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Pencatatan Bukti & Dokumen Kegiatan Pengelolaan" kode="D7" deskripsi="Per batch yang diterima: proses pengelolaan, tanggal proses, hasil (berat residu), dan bukti (foto/berita acara). Batch SELESAI mengurangi kapasitas terpakai." />
      <Flash pesan={sp.pesan} />
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Diterima (belum diproses)" nilai={hitung("DITERIMA").length} sub={berat(hitung("DITERIMA").reduce((s, b) => s + b.beratKg, 0))} tone="warning" />
        <Stat label="Diproses" nilai={hitung("DIPROSES").length} sub={berat(hitung("DIPROSES").reduce((s, b) => s + b.beratKg, 0))} />
        <Stat label="Selesai" nilai={hitung("SELESAI").length} sub={berat(hitung("SELESAI").reduce((s, b) => s + b.beratKg, 0))} tone="success" />
      </div>
      <Card>
        <CardContent className="p-0 pt-4">
          <div className="px-4">
            <Toolbar
              placeholder="Cari batch / permintaan / penghasil…"
              filters={[
                { name: "status", label: "Status", options: STATUS_BATCH.map((s) => ({ value: s, label: LABEL_STATUS_BATCH[s] })) },
                { name: "fasilitas", label: "Fasilitas", options: fasilitas.map((f) => ({ value: String(f.id), label: f.nama.replace("Fasilitas Penampungan Limbah B3 DLH Sumbar – ", "") })) },
                { name: "proses", label: "Proses", options: PROSES_PENGELOLAAN.map((p) => ({ value: p, label: LABEL_PROSES[p] })) },
              ]}
            />
          </div>
          {!pg.rows.length ? (
            <div className="p-4">
              <EmptyState icon={<FileText />} judul="Tidak ada batch" />
            </div>
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Batch</TH>
                  <TH>Diterima</TH>
                  <TH>Asal</TH>
                  <TH>Fasilitas / area</TH>
                  <TH className="text-right">Berat</TH>
                  <TH>Proses</TH>
                  <TH>Bukti</TH>
                  <TH>Status</TH>
                </tr>
              </THead>
              <TBody>
                {pg.rows.map((b) => (
                  <TR key={b.id}>
                    <TD>
                      <Link href={`/dlh/batch/${b.id}`} className="font-mono text-xs font-semibold text-primary hover:underline">
                        {b.kode}
                      </Link>
                    </TD>
                    <TD className="whitespace-nowrap">{tanggalPendek(b.tanggalPenerimaan)}</TD>
                    <TD className="text-xs">{b.permintaan ? `${b.permintaan.kode} · ${b.permintaan.penghasil.nama}` : b.keterangan}</TD>
                    <TD className="text-xs">
                      {b.fasilitas.nama.replace("Fasilitas Penampungan Limbah B3 DLH Sumbar – ", "")} · {b.area.nama}
                    </TD>
                    <TD className="text-right whitespace-nowrap">{berat(b.beratKg)}</TD>
                    <TD className="text-xs">{b.proses ? LABEL_PROSES[b.proses] : "-"}</TD>
                    <TD className="text-xs">{parseJsonArray(b.dokumenBukti).length || "-"}</TD>
                    <TD>
                      <StatusBatchBadge status={b.status} />
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
          <Pagination {...pg} basePath="/dlh/batch" params={sp} />
        </CardContent>
      </Card>
    </div>
  );
}
