import Link from "next/link";
import { BadgeCheck, CircleX, FileText, ShieldCheck } from "lucide-react";
import { wajibDlh } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LABEL_STATUS_SERTIFIKASI, STATUS_SERTIFIKASI, statusEfektif, type StatusSertifikasi } from "@/lib/domain/sertifikasi";
import { Card, DL, EmptyState, Field, PageHeader, Textarea } from "@/components/ui";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { BadgeContoh, BadgeStatusSertifikasi, DaftarKategori, labelKegiatan } from "@/components/sertifikasi";
import { periksaSertifikasi } from "@/app/actions/sertifikasi";
import { tanggal, tanggalWaktu } from "@/lib/format";
import { cn, str } from "@/lib/utils";

export const metadata = { title: "Verifikasi Sertifikasi" };

export default async function DlhSertifikasiPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await wajibDlh();
  const sp = await searchParams;
  const now = new Date();
  const filter = (STATUS_SERTIFIKASI as readonly string[]).includes(str(sp.status)) ? (str(sp.status) as StatusSertifikasi) : "MENUNGGU";
  const semua = await prisma.sertifikasi.findMany({ include: { pengelola: { include: { wilayah: true } } }, orderBy: [{ updatedAt: "desc" }] });
  const hitung = Object.fromEntries(STATUS_SERTIFIKASI.map((st) => [st, semua.filter((s) => statusEfektif(s, now) === st).length])) as Record<StatusSertifikasi, number>;
  const rows = semua.filter((s) => statusEfektif(s, now) === filter);
  const pemeriksa = new Map((await prisma.user.findMany({ where: { id: { in: rows.map((r) => r.diperiksaOlehId).filter((x): x is number => !!x) } }, select: { id: true, nama: true } })).map((u) => [u.id, u.nama]));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Verifikasi Sertifikasi Pengelola" deskripsi="Periksa nomor, cakupan kategori limbah, masa berlaku, dan dokumen pendukung sebelum memverifikasi. Sertifikasi yang lewat masa berlaku otomatis berstatus Kedaluwarsa." />
      <div className="flex flex-wrap gap-2">
        {STATUS_SERTIFIKASI.map((st) => (
          <Link
            key={st}
            href={`/dlh/sertifikasi?status=${st}`}
            className={cn("rounded-full px-4 py-2 text-sm font-semibold ring-1 ring-border transition", filter === st ? "bg-gradient-to-r from-emerald-500 to-teal-600 text-white ring-0" : "bg-white/80 hover:bg-white")}
          >
            {LABEL_STATUS_SERTIFIKASI[st]} ({hitung[st]})
          </Link>
        ))}
      </div>
      {!rows.length ? (
        <Card className="p-6">
          <EmptyState icon={<ShieldCheck />} judul={`Tidak ada sertifikasi berstatus "${LABEL_STATUS_SERTIFIKASI[filter]}"`} />
        </Card>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {rows.map((s) => (
            <Card key={s.id} className="flex flex-col gap-4 p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-bold">{s.pengelola.nama}</p>
                  <p className="text-xs text-muted-foreground">{s.pengelola.wilayah.nama}</p>
                </div>
                <div className="flex gap-1">
                  {s.contoh ? <BadgeContoh /> : null}
                  <BadgeStatusSertifikasi s={s} />
                </div>
              </div>
              <DL
                items={[
                  ["Nomor", <span key="n" className="font-mono text-xs">{s.nomor}</span>],
                  ["Kegiatan", labelKegiatan([s.jenisKegiatan])],
                  ["Kategori", <DaftarKategori key="k" json={s.kategoriLimbah} />],
                  ["Penerbit", s.penerbit],
                  ["Masa berlaku", `${tanggal(s.tanggalTerbit)} – ${tanggal(s.berlakuSampai)}`],
                  [
                    "Dokumen",
                    s.dokumenUrl ? (
                      <a key="d" href={s.dokumenUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-teal-700 underline">
                        <FileText className="size-4" /> {s.dokumenNama ?? "Lihat dokumen"}
                      </a>
                    ) : (
                      "—"
                    ),
                  ],
                  ...(s.diperiksaAt ? ([["Diperiksa", `${s.diperiksaOlehId ? pemeriksa.get(s.diperiksaOlehId) ?? "DLH" : "DLH"} · ${tanggalWaktu(s.diperiksaAt)}`]] as [string, React.ReactNode][]) : []),
                  ...(s.alasanTolak ? ([["Alasan tolak", s.alasanTolak]] as [string, React.ReactNode][]) : []),
                ]}
              />
              {filter === "MENUNGGU" || filter === "DITOLAK" || filter === "TERVERIFIKASI" ? (
                <div className="flex flex-col gap-3 border-t pt-4">
                  {filter !== "TERVERIFIKASI" ? (
                    <ActionForm action={periksaSertifikasi} konfirmasi={`Verifikasi sertifikasi ${s.nomor}?`}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="keputusan" value="TERVERIFIKASI" />
                      <SubmitButton className="w-full sm:w-auto">
                        <BadgeCheck /> Verifikasi
                      </SubmitButton>
                    </ActionForm>
                  ) : null}
                  {filter !== "DITOLAK" ? (
                    <details className="rounded-2xl border bg-white/60 p-3">
                      <summary className="cursor-pointer text-sm font-semibold text-rose-700">{filter === "TERVERIFIKASI" ? "Cabut / tolak sertifikasi" : "Tolak dengan alasan"}</summary>
                      <ActionForm action={periksaSertifikasi} className="mt-3 flex flex-col gap-2">
                        <input type="hidden" name="id" value={s.id} />
                        <input type="hidden" name="keputusan" value="DITOLAK" />
                        <Field label="Alasan penolakan" htmlFor={`alasan-${s.id}`}>
                          <Textarea id={`alasan-${s.id}`} name="alasan" required minLength={5} maxLength={400} placeholder="mis. Dokumen tidak terbaca / masa berlaku tidak sesuai" />
                        </Field>
                        <SubmitButton variant="destructive" className="w-full sm:w-auto">
                          <CircleX /> Tolak sertifikasi
                        </SubmitButton>
                      </ActionForm>
                    </details>
                  ) : null}
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
