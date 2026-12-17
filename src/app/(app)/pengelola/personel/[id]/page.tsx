import Link from "next/link";
import { notFound } from "next/navigation";
import { FileUp, Trash } from "lucide-react";
import { wajibPengelola } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cekKelayakanPersonel, statusDokumen } from "@/lib/domain/kapasitas";
import { JENIS_DOKUMEN, LABEL_JENIS_DOKUMEN, LABEL_JENIS_PERSONEL } from "@/lib/domain/konstanta";
import { Alert, Card, CardContent, CardHeader, CardTitle, EmptyState, Field, Input, LinkButton, PageHeader, Select, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { DokumenBadge, StatusBadge } from "@/components/badges";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { hapusDokumen, tambahDokumen } from "@/app/actions/pengelola";
import { tanggal } from "@/lib/format";
import { PersonelForm } from "../PersonelForm";

export const metadata = { title: "Detail Personel" };

export default async function DetailPersonel({ params }: { params: Promise<{ id: string }> }) {
  const { pengelolaId } = await wajibPengelola();
  const { id } = await params;
  const p = await prisma.personel.findFirst({
    where: { id: Number(id), pengelolaId },
    include: {
      dokumen: { orderBy: { berlakuSampai: "asc" } },
      tugasPengemudi: { include: { permintaan: { include: { penghasil: true } }, kendaraan: true }, orderBy: { tanggalJemput: "desc" }, take: 20 },
      tugasPetugas: { include: { permintaan: { include: { penghasil: true } }, kendaraan: true }, orderBy: { tanggalJemput: "desc" }, take: 20 },
    },
  });
  if (!p) notFound();
  const now = new Date();
  const kelayakan = cekKelayakanPersonel(p, now);
  const tugas = [...p.tugasPengemudi.map((t) => ({ ...t, peran: "Pengemudi" })), ...p.tugasPetugas.map((t) => ({ ...t, peran: "Petugas" }))].sort((a, b) => b.tanggalJemput.getTime() - a.tanggalJemput.getTime()).slice(0, 20);
  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul={p.nama} kode="K6" deskripsi={`${LABEL_JENIS_PERSONEL[p.jenis]} · ${p.noHp}`} aksi={<LinkButton href="/pengelola/personel" variant="outline">Kembali</LinkButton>} />
      {kelayakan.length ? (
        <Alert variant="error">
          <div>
            <b>Tidak dapat ditugaskan:</b> {kelayakan.join("; ")}
          </div>
        </Alert>
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Data personel</CardTitle>
        </CardHeader>
        <CardContent>
          <PersonelForm p={p} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Dokumen kompetensi</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Table>
            <THead>
              <tr>
                <TH>Jenis</TH>
                <TH>Nomor</TH>
                <TH>Berlaku sampai</TH>
                <TH>Status</TH>
                <TH>File</TH>
                <TH></TH>
              </tr>
            </THead>
            <TBody>
              {p.dokumen.map((d) => {
                const st = statusDokumen(d.berlakuSampai, now);
                return (
                  <TR key={d.id}>
                    <TD>{LABEL_JENIS_DOKUMEN[d.jenis]}</TD>
                    <TD className="font-mono text-xs">{d.nomor}</TD>
                    <TD>{tanggal(d.berlakuSampai)}</TD>
                    <TD>
                      <DokumenBadge status={st.status} sisaHari={st.sisaHari} />
                    </TD>
                    <TD>{d.fileUrl ? <a href={d.fileUrl} target="_blank" className="text-primary underline">Lihat</a> : <span className="text-xs text-muted-foreground">-</span>}</TD>
                    <TD>
                      <ActionForm action={hapusDokumen} konfirmasi="Hapus dokumen ini?">
                        <input type="hidden" name="id" value={d.id} />
                        <SubmitButton variant="ghost" size="sm">
                          <Trash />
                        </SubmitButton>
                      </ActionForm>
                    </TD>
                  </TR>
                );
              })}
            </TBody>
          </Table>
          <ActionForm action={tambahDokumen} className="grid gap-3 rounded-lg border bg-muted/40 p-3 sm:grid-cols-2 lg:grid-cols-5" resetOnSuccess>
            <input type="hidden" name="personelId" value={p.id} />
            <Field label="Jenis dokumen" htmlFor="jenis">
              <Select id="jenis" name="jenis">
                {JENIS_DOKUMEN.map((j) => (
                  <option key={j} value={j}>
                    {LABEL_JENIS_DOKUMEN[j]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Nomor" htmlFor="nomor">
              <Input id="nomor" name="nomor" required />
            </Field>
            <Field label="Berlaku sampai" htmlFor="berlakuSampai">
              <Input id="berlakuSampai" name="berlakuSampai" type="date" required />
            </Field>
            <Field label="File (PDF/JPG/PNG, ≤ 5 MB)" htmlFor="file">
              <Input id="file" name="file" type="file" accept=".pdf,.jpg,.jpeg,.png" />
            </Field>
            <div className="flex items-end">
              <SubmitButton className="w-full">
                <FileUp /> Unggah dokumen
              </SubmitButton>
            </div>
          </ActionForm>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Riwayat penugasan (20 terakhir)</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!tugas.length ? (
            <div className="p-4">
              <EmptyState judul="Belum pernah ditugaskan" />
            </div>
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Tanggal</TH>
                  <TH>Order</TH>
                  <TH>Penghasil</TH>
                  <TH>Kendaraan</TH>
                  <TH>Peran</TH>
                  <TH>Status</TH>
                </tr>
              </THead>
              <TBody>
                {tugas.map((t) => (
                  <TR key={`${t.peran}-${t.id}`}>
                    <TD>{tanggal(t.tanggalJemput)}</TD>
                    <TD>
                      <Link href={`/pengelola/order/${t.permintaanId}`} className="font-mono text-xs text-primary hover:underline">
                        {t.permintaan.kode}
                      </Link>
                    </TD>
                    <TD>{t.permintaan.penghasil.nama}</TD>
                    <TD>{t.kendaraan.nopol}</TD>
                    <TD>{t.peran}</TD>
                    <TD>
                      <StatusBadge status={t.permintaan.status} />
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
