import Link from "next/link";
import { Car, Pencil, Plus, Trash } from "lucide-react";
import { wajibPengelola } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { statusDokumen } from "@/lib/domain/kapasitas";
import { JENIS_KENDARAAN, LABEL_JENIS_KENDARAAN, STATUS_KENDARAAN, LABEL_STATUS_KENDARAAN, parseJsonArray } from "@/lib/domain/konstanta";
import { Card, CardContent, CardHeader, CardTitle, EmptyState, Field, Input, PageHeader, Select, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { DokumenBadge, StatusKendaraanBadge } from "@/components/badges";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { hapusKendaraan, simpanKendaraan } from "@/app/actions/pengelola";
import { Toolbar } from "@/components/table/Toolbar";
import { Pagination } from "@/components/table/Pagination";
import { berat, tanggal } from "@/lib/format";
import { hariKey } from "@/lib/waktu";
import { paginasi, str } from "@/lib/utils";

export const metadata = { title: "Kendaraan" };

export default async function KendaraanPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { pengelolaId } = await wajibPengelola();
  const sp = await searchParams;
  const now = new Date();
  const [semua, jenis] = await Promise.all([
    prisma.kendaraan.findMany({ where: { pengelolaId }, include: { _count: { select: { penugasan: true } } }, orderBy: { nopol: "asc" } }),
    prisma.jenisLimbah.findMany({ orderBy: { kode: "asc" } }),
  ]);
  const editId = Number(str(sp.edit)) || 0;
  const edit = semua.find((k) => k.id === editId);
  const q = str(sp.q).toLowerCase();
  const rows = semua.filter((k) => (q ? k.nopol.toLowerCase().includes(q) : true)).filter((k) => (str(sp.status) ? k.status === str(sp.status) : true));
  const pg = paginasi(rows, Number(str(sp.hal)) || 1, 10);
  const izinEdit = edit ? parseJsonArray(edit.jenisLimbahDiizinkan) : [];
  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Kendaraan Pengangkut" kode="K6" deskripsi="Kendaraan dengan izin angkut kedaluwarsa, kapasitas terlampaui, atau jenis limbah tidak diizinkan tidak dapat dijadwalkan." />
      <Card>
        <CardHeader>
          <CardTitle>{edit ? `Ubah ${edit.nopol}` : "Tambah kendaraan"}</CardTitle>
        </CardHeader>
        <CardContent>
          <ActionForm key={edit?.id ?? "baru"} action={simpanKendaraan} className="flex flex-col gap-3">
            {edit ? <input type="hidden" name="id" value={edit.id} /> : null}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Field label="Nopol" htmlFor="nopol">
                <Input id="nopol" name="nopol" defaultValue={edit?.nopol} placeholder="BA 8123 AL" required />
              </Field>
              <Field label="Jenis" htmlFor="jenis">
                <Select id="jenis" name="jenis" defaultValue={edit?.jenis ?? "TRUK_BOX"}>
                  {JENIS_KENDARAAN.map((j) => (
                    <option key={j} value={j}>
                      {LABEL_JENIS_KENDARAAN[j]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Kapasitas (kg)" htmlFor="kapasitasKg">
                <Input id="kapasitasKg" name="kapasitasKg" type="number" min={100} step={100} defaultValue={edit?.kapasitasKg ?? 3000} required />
              </Field>
              <Field label="Izin angkut berlaku s/d" htmlFor="izin">
                <Input id="izin" name="izinAngkutBerlakuSampai" type="date" defaultValue={edit ? hariKey(edit.izinAngkutBerlakuSampai) : ""} required />
              </Field>
              <Field label="Status" htmlFor="status">
                <Select id="status" name="status" defaultValue={edit?.status ?? "SIAGA"}>
                  {STATUS_KENDARAAN.map((s) => (
                    <option key={s} value={s}>
                      {LABEL_STATUS_KENDARAAN[s]}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <div>
              <p className="mb-1 text-sm font-medium">Jenis limbah yang diizinkan</p>
              <div className="grid gap-1 sm:grid-cols-3 lg:grid-cols-5">
                {jenis.map((j) => (
                  <label key={j.id} className="flex items-center gap-2 text-xs">
                    <input type="checkbox" name="jenisLimbahDiizinkan" value={j.kode} defaultChecked={izinEdit.includes(j.kode)} className="accent-teal-700" />
                    <span className="font-mono font-semibold">{j.kode}</span> <span className="truncate">{j.nama}</span>
                  </label>
                ))}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">A337-1 (infeksius) wajib box berpendingin atau truk box tertutup.</p>
            </div>
            <div className="flex gap-2">
              <SubmitButton>
                <Plus /> {edit ? "Simpan perubahan" : "Tambah kendaraan"}
              </SubmitButton>
              {edit ? (
                <Link href="/pengelola/kendaraan" className="inline-flex h-9 items-center rounded-md border px-4 text-sm hover:bg-muted">
                  Batal
                </Link>
              ) : null}
            </div>
          </ActionForm>
        </CardContent>
      </Card>
      <Card>
        <CardContent className="p-0 pt-4">
          <div className="px-4">
            <Toolbar placeholder="Cari nopol…" filters={[{ name: "status", label: "Status", options: STATUS_KENDARAAN.map((s) => ({ value: s, label: LABEL_STATUS_KENDARAAN[s] })) }]} />
          </div>
          {!pg.rows.length ? (
            <div className="p-4">
              <EmptyState icon={<Car />} judul="Belum ada kendaraan" />
            </div>
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Nopol</TH>
                  <TH>Jenis</TH>
                  <TH className="text-right">Kapasitas</TH>
                  <TH>Jenis limbah diizinkan</TH>
                  <TH>Izin angkut</TH>
                  <TH>Status</TH>
                  <TH></TH>
                </tr>
              </THead>
              <TBody>
                {pg.rows.map((k) => {
                  const st = statusDokumen(k.izinAngkutBerlakuSampai, now);
                  return (
                    <TR key={k.id}>
                      <TD className="font-mono font-semibold">{k.nopol}</TD>
                      <TD>{LABEL_JENIS_KENDARAAN[k.jenis]}</TD>
                      <TD className="text-right">{berat(k.kapasitasKg)}</TD>
                      <TD className="max-w-xs font-mono text-[11px]">{parseJsonArray(k.jenisLimbahDiizinkan).join(", ")}</TD>
                      <TD className="whitespace-nowrap">
                        {tanggal(k.izinAngkutBerlakuSampai)} <DokumenBadge status={st.status} sisaHari={st.sisaHari} />
                      </TD>
                      <TD>
                        <StatusKendaraanBadge status={k.status} />
                      </TD>
                      <TD>
                        <div className="flex gap-1">
                          <Link href={`/pengelola/kendaraan?edit=${k.id}`} className="rounded-md p-1.5 hover:bg-muted" aria-label="Ubah">
                            <Pencil className="size-4" />
                          </Link>
                          {k._count.penugasan === 0 ? (
                            <ActionForm action={hapusKendaraan} konfirmasi={`Hapus ${k.nopol}?`}>
                              <input type="hidden" name="id" value={k.id} />
                              <SubmitButton variant="ghost" size="sm">
                                <Trash />
                              </SubmitButton>
                            </ActionForm>
                          ) : null}
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}
          <Pagination {...pg} basePath="/pengelola/kendaraan" params={sp} />
        </CardContent>
      </Card>
    </div>
  );
}
