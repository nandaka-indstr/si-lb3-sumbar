import Link from "next/link";
import { Users } from "lucide-react";
import { wajibPengelola } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cekKelayakanPersonel, statusDokumen } from "@/lib/domain/kapasitas";
import { LABEL_JENIS_DOKUMEN, LABEL_JENIS_PERSONEL } from "@/lib/domain/konstanta";
import { Badge, Card, CardContent, CardHeader, CardTitle, EmptyState, PageHeader, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { DokumenBadge } from "@/components/badges";
import { Toolbar } from "@/components/table/Toolbar";
import { Pagination } from "@/components/table/Pagination";
import { paginasi, str } from "@/lib/utils";
import { PersonelForm } from "./PersonelForm";

export const metadata = { title: "Pengemudi & Petugas" };

export default async function PersonelPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { pengelolaId } = await wajibPengelola();
  const sp = await searchParams;
  const now = new Date();
  const semua = await prisma.personel.findMany({ where: { pengelolaId }, include: { dokumen: true, _count: { select: { tugasPengemudi: true, tugasPetugas: true } } }, orderBy: { nama: "asc" } });
  const q = str(sp.q).toLowerCase();
  const jenis = str(sp.jenis);
  const st = str(sp.status);
  const rows = semua
    .map((p) => {
      const kelayakan = cekKelayakanPersonel(p, now);
      const dok = p.dokumen.map((d) => ({ ...d, st: statusDokumen(d.berlakuSampai, now) }));
      const peringatan = dok.some((d) => d.st.status !== "BERLAKU");
      return { ...p, kelayakan, dok, peringatan };
    })
    .filter((p) => (q ? `${p.nama} ${p.nik} ${p.noHp}`.toLowerCase().includes(q) : true))
    .filter((p) => (jenis ? p.jenis === jenis : true))
    .filter((p) => (st === "TIDAK_LAYAK" ? p.kelayakan.length > 0 : st === "PERINGATAN" ? p.peringatan : true));
  const pg = paginasi(rows, Number(str(sp.hal)) || 1, 10);
  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Data Pengemudi & Petugas" kode="K6" deskripsi="Dokumen kompetensi yang kedaluwarsa membuat personel tidak dapat ditugaskan; peringatan muncul 30 hari sebelum kedaluwarsa." />
      <Card>
        <CardHeader>
          <CardTitle>Tambah personel</CardTitle>
        </CardHeader>
        <CardContent>
          <PersonelForm />
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-0 pt-4">
          <div className="px-4">
            <Toolbar
              placeholder="Cari nama / NIK / HP…"
              filters={[
                { name: "jenis", label: "Jenis", options: [{ value: "PENGEMUDI", label: "Pengemudi" }, { value: "PETUGAS", label: "Petugas" }] },
                { name: "status", label: "Status", options: [{ value: "PERINGATAN", label: "Ada peringatan dokumen" }, { value: "TIDAK_LAYAK", label: "Tidak dapat ditugaskan" }] },
              ]}
            />
          </div>
          {!pg.rows.length ? (
            <div className="p-4">
              <EmptyState icon={<Users />} judul="Belum ada personel" />
            </div>
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Nama</TH>
                  <TH>Jenis</TH>
                  <TH>No. HP</TH>
                  <TH>Dokumen kompetensi</TH>
                  <TH>Kelayakan</TH>
                  <TH className="text-right">Riwayat tugas</TH>
                </tr>
              </THead>
              <TBody>
                {pg.rows.map((p) => (
                  <TR key={p.id}>
                    <TD>
                      <Link href={`/pengelola/personel/${p.id}`} className="font-medium text-primary hover:underline">
                        {p.nama}
                      </Link>
                      <p className="font-mono text-[11px] text-muted-foreground">{p.nik}</p>
                    </TD>
                    <TD>{LABEL_JENIS_PERSONEL[p.jenis]}</TD>
                    <TD>{p.noHp}</TD>
                    <TD>
                      <div className="flex flex-col gap-1">
                        {p.dok.map((d) => (
                          <span key={d.id} className="flex items-center gap-1 text-xs">
                            {LABEL_JENIS_DOKUMEN[d.jenis]} <DokumenBadge status={d.st.status} sisaHari={d.st.sisaHari} />
                          </span>
                        ))}
                        {!p.dok.length ? <span className="text-xs text-red-700">Belum ada dokumen</span> : null}
                      </div>
                    </TD>
                    <TD>{p.kelayakan.length ? <Badge variant="red" title={p.kelayakan.join("; ")}>Tidak dapat ditugaskan</Badge> : <Badge variant="green">Dapat ditugaskan</Badge>}</TD>
                    <TD className="text-right">{p._count.tugasPengemudi + p._count.tugasPetugas}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
          <Pagination {...pg} basePath="/pengelola/personel" params={sp} />
        </CardContent>
      </Card>
    </div>
  );
}
