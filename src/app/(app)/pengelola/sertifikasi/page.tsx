import Link from "next/link";
import { BadgeCheck, FileText, Pencil, Plus } from "lucide-react";
import { wajibPengelola } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { parseJsonArray } from "@/lib/domain/konstanta";
import { kategoriTercakup, LABEL_KATEGORI, statusEfektif } from "@/lib/domain/sertifikasi";
import { Alert, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, PageHeader, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { SertifikasiFields } from "@/components/SertifikasiFields";
import { BadgeContoh, BadgeStatusSertifikasi, DaftarKategori, labelKegiatan } from "@/components/sertifikasi";
import { perbaruiSertifikasi, tambahSertifikasi } from "@/app/actions/sertifikasi";
import { tanggal } from "@/lib/format";
import { str } from "@/lib/utils";

export const metadata = { title: "Sertifikasi" };

export default async function SertifikasiPengelolaPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { pengelolaId } = await wajibPengelola();
  const sp = await searchParams;
  const now = new Date();
  const daftar = await prisma.sertifikasi.findMany({ where: { pengelolaId }, orderBy: [{ berlakuSampai: "desc" }] });
  const edit = daftar.find((s) => s.id === Number(str(sp.edit)));
  const cakup = [...kategoriTercakup(daftar, now)];

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        judul="Sertifikasi & Perizinan"
        deskripsi="Penghasil hanya bisa mengirim permintaan ke pengelola yang sertifikasinya terverifikasi DLH, masih berlaku, dan mencakup kategori limbah yang diminta."
      />
      {cakup.length ? (
        <Alert variant="success">
          <BadgeCheck />
          <div>
            <p className="font-semibold">Kategori limbah yang saat ini bisa Anda layani</p>
            <p>{cakup.map((k) => LABEL_KATEGORI[k]).join(" · ")}</p>
          </div>
        </Alert>
      ) : (
        <Alert variant="warning">
          <BadgeCheck />
          <p>Belum ada sertifikasi aktif. Perusahaan Anda belum tampil di pencarian penghasil sampai DLH memverifikasi minimal satu sertifikasi.</p>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Daftar sertifikasi</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!daftar.length ? (
            <div className="px-6 pb-6">
              <EmptyState icon={<FileText />} judul="Belum ada sertifikasi" deskripsi="Tambahkan sertifikasi di bawah." />
            </div>
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Nomor</TH>
                  <TH>Kegiatan</TH>
                  <TH>Kategori limbah</TH>
                  <TH>Masa berlaku</TH>
                  <TH>Status</TH>
                  <TH></TH>
                </tr>
              </THead>
              <TBody>
                {daftar.map((s) => {
                  const st = statusEfektif(s, now);
                  return (
                    <TR key={s.id}>
                      <TD>
                        <p className="font-mono text-xs font-semibold">{s.nomor}</p>
                        <p className="text-xs text-muted-foreground">{s.penerbit}</p>
                        {s.contoh ? <BadgeContoh /> : null}
                      </TD>
                      <TD>{labelKegiatan([s.jenisKegiatan])}</TD>
                      <TD className="max-w-sm">
                        <DaftarKategori json={s.kategoriLimbah} />
                      </TD>
                      <TD className="whitespace-nowrap text-xs">
                        {tanggal(s.tanggalTerbit)} – {tanggal(s.berlakuSampai)}
                      </TD>
                      <TD>
                        <BadgeStatusSertifikasi s={s} />
                        {st === "DITOLAK" && s.alasanTolak ? <p className="mt-1 max-w-56 text-xs text-rose-700">Alasan: {s.alasanTolak}</p> : null}
                      </TD>
                      <TD>
                        <div className="flex items-center gap-1">
                          {s.dokumenUrl ? (
                            <a href={s.dokumenUrl} target="_blank" rel="noreferrer" className="rounded-md p-1.5 hover:bg-muted" aria-label="Lihat dokumen">
                              <FileText className="size-4" />
                            </a>
                          ) : null}
                          <Link href={`/pengelola/sertifikasi?edit=${s.id}#form`} className="rounded-md p-1.5 hover:bg-muted" aria-label="Perbarui">
                            <Pencil className="size-4" />
                          </Link>
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card id="form">
        <CardHeader>
          <CardTitle>{edit ? `Perbarui sertifikasi ${edit.nomor}` : "Tambah sertifikasi"}</CardTitle>
          <CardDescription>{edit ? "Setelah disimpan, sertifikasi kembali berstatus Menunggu verifikasi DLH." : "Sertifikasi baru berstatus Menunggu verifikasi sampai diperiksa DLH."}</CardDescription>
        </CardHeader>
        <CardContent>
          <ActionForm key={edit?.id ?? "baru"} action={edit ? perbaruiSertifikasi : tambahSertifikasi} resetOnSuccess={!edit} className="flex flex-col gap-4">
            {edit ? <input type="hidden" name="id" value={edit.id} /> : null}
            <SertifikasiFields awal={edit ? { ...edit, kategoriLimbah: JSON.stringify(parseJsonArray(edit.kategoriLimbah)) } : undefined} dokumenWajib={!edit || !edit.dokumenUrl} />
            <div className="flex gap-2">
              <SubmitButton>
                <Plus /> {edit ? "Simpan & ajukan ulang" : "Ajukan sertifikasi"}
              </SubmitButton>
              {edit ? (
                <Link href="/pengelola/sertifikasi" className="inline-flex h-10 items-center rounded-full px-5 text-sm font-semibold ring-1 ring-border hover:bg-surface">
                  Batal
                </Link>
              ) : null}
            </div>
          </ActionForm>
        </CardContent>
      </Card>
    </div>
  );
}
