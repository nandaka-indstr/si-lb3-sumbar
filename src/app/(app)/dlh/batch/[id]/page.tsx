import Link from "next/link";
import { notFound } from "next/navigation";
import { Save } from "lucide-react";
import { wajibDlh } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { LABEL_PROSES, PROSES_PENGELOLAAN, parseJsonArray } from "@/lib/domain/konstanta";
import { Card, CardContent, CardHeader, CardTitle, DL, Field, Input, LinkButton, PageHeader, Select, Textarea } from "@/components/ui";
import { StatusBatchBadge } from "@/components/badges";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { simpanBatch } from "@/app/actions/dlh";
import { berat, tanggal, tanggalWaktu } from "@/lib/format";
import { hariKey } from "@/lib/waktu";

export const metadata = { title: "Detail Batch" };

export default async function BatchDetail({ params }: { params: Promise<{ id: string }> }) {
  await wajibDlh();
  const { id } = await params;
  const b = await prisma.batchPengelolaan.findUnique({ where: { id: Number(id) }, include: { area: true, fasilitas: true, permintaan: { include: { penghasil: true, pengelola: true, items: { include: { jenisLimbah: true } } } } } });
  if (!b) notFound();
  const bukti = parseJsonArray<{ nama: string; url: string }>(b.dokumenBukti);
  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul={`Batch ${b.kode}`} kode="D7" deskripsi={<span className="flex items-center gap-2">{b.fasilitas.nama} · {b.area.nama} · <StatusBatchBadge status={b.status} /></span>} aksi={<LinkButton href="/dlh/batch" variant="outline">Kembali</LinkButton>} />
      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Data batch</CardTitle>
          </CardHeader>
          <CardContent>
            <DL
              items={[
                ["Tanggal penerimaan", tanggalWaktu(b.tanggalPenerimaan)],
                ["Berat", berat(b.beratKg)],
                ["Area", `${b.area.nama} (${b.area.kelompok})`],
                ["Permintaan", b.permintaan ? <Link key="p" href={`/dlh/verifikasi/${b.permintaan.id}`} className="font-mono text-primary underline">{b.permintaan.kode}</Link> : b.keterangan ?? "-"],
                ["Penghasil", b.permintaan?.penghasil.nama ?? "-"],
                ["Pengangkut", b.permintaan?.pengelola.nama ?? "-"],
                ["Jenis", b.permintaan ? b.permintaan.items.map((i) => i.jenisLimbah.kode).join(", ") : "-"],
                ["Proses", b.proses ? LABEL_PROSES[b.proses] : "-"],
                ["Tanggal proses", b.tanggalProses ? tanggal(b.tanggalProses) : "-"],
                ["Hasil", b.hasil ?? "-"],
                ["Berat residu", b.beratResiduKg !== null ? berat(b.beratResiduKg) : "-"],
              ]}
            />
            {bukti.length ? (
              <div className="mt-3 text-sm">
                <p className="font-medium">Bukti</p>
                <ul className="list-disc pl-5">
                  {bukti.map((d) => (
                    <li key={d.url}>
                      <a href={d.url} target="_blank" className="text-primary underline">
                        {d.nama}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{b.status === "SELESAI" ? "Batch telah selesai" : "Catat kegiatan pengelolaan"}</CardTitle>
          </CardHeader>
          <CardContent>
            {b.status === "SELESAI" ? (
              <p className="text-sm text-muted-foreground">Batch selesai sudah tidak lagi dihitung sebagai kapasitas terpakai.</p>
            ) : (
              <ActionForm action={simpanBatch} className="flex flex-col gap-3">
                <input type="hidden" name="id" value={b.id} />
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Proses" htmlFor="proses">
                    <Select id="proses" name="proses" defaultValue={b.proses ?? (b.area.kelompok === "INFEKSIUS" ? "INSINERASI" : "")} required>
                      <option value="">— pilih proses —</option>
                      {PROSES_PENGELOLAAN.map((p) => (
                        <option key={p} value={p}>
                          {LABEL_PROSES[p]}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <Field label="Tanggal proses" htmlFor="tp">
                    <Input id="tp" name="tanggalProses" type="date" defaultValue={hariKey(b.tanggalProses ?? new Date())} required />
                  </Field>
                  <Field label="Status" htmlFor="st">
                    <Select id="st" name="status" defaultValue="SELESAI">
                      <option value="DIPROSES">Diproses</option>
                      <option value="SELESAI">Selesai</option>
                    </Select>
                  </Field>
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Berat residu (kg)" htmlFor="res" hint="mis. abu insinerasi">
                    <Input id="res" name="beratResiduKg" type="number" step="0.1" min="0" defaultValue={b.beratResiduKg ?? ""} />
                  </Field>
                  <Field label="Keterangan hasil" htmlFor="hasil" className="sm:col-span-2">
                    <Textarea id="hasil" name="hasil" rows={2} defaultValue={b.hasil ?? ""} placeholder="mis. Insinerasi suhu 1.000°C, abu dikemas untuk penimbunan" />
                  </Field>
                </div>
                <Field label="Unggah bukti (foto / berita acara PDF, ≤ 2 MB per file)" htmlFor="bukti">
                  <Input id="bukti" name="bukti" type="file" accept=".pdf,.jpg,.jpeg,.png" multiple />
                </Field>
                <SubmitButton className="sm:self-start">
                  <Save /> Simpan pencatatan
                </SubmitButton>
              </ActionForm>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
