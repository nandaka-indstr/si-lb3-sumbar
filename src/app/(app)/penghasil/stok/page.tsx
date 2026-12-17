import Link from "next/link";
import { Snowflake, Trash, Truck, Warehouse } from "lucide-react";
import { wajibPenghasil } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { statusMasaSimpan } from "@/lib/domain/masaSimpan";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, LinkButton, PageHeader, Stat, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { DaftarKarakteristik, KodeLimbah, WARNA_LEVEL } from "@/components/badges";
import { Hitungmundur } from "@/components/Hitungmundur";
import { Toolbar } from "@/components/table/Toolbar";
import { Pagination } from "@/components/table/Pagination";
import { ActionForm, SubmitButton } from "@/components/ActionForm";
import { hapusStok } from "@/app/actions/penghasil";
import { berat, tanggalWaktu } from "@/lib/format";
import { keInputDatetime } from "@/lib/waktu";
import { paginasi, str } from "@/lib/utils";
import { StokForm } from "./StokForm";

export const metadata = { title: "Stok TPS" };

const LABEL_STATUS_STOK: Record<string, string> = { TERSIMPAN: "Tersimpan", DIAJUKAN: "Diajukan", DISERAHKAN: "Diserahkan" };

export default async function StokPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { penghasilId } = await wajibPenghasil();
  const sp = await searchParams;
  const now = new Date();
  const [jenis, stok] = await Promise.all([
    prisma.jenisLimbah.findMany({ orderBy: { kode: "asc" } }),
    prisma.stokTPS.findMany({ where: { penghasilId }, include: { jenisLimbah: true }, orderBy: { batasSimpan: "asc" } }),
  ]);
  const status = str(sp.status) || "AKTIF";
  const level = str(sp.level);
  const q = str(sp.q).toLowerCase();
  const rows = stok
    .map((s) => ({ ...s, st: statusMasaSimpan(now, s.tanggalDihasilkan, s.batasSimpan) }))
    .filter((s) => (status === "AKTIF" ? s.status !== "DISERAHKAN" : status ? s.status === status : true))
    .filter((s) => (level ? s.st.level === level : true))
    .filter((s) => (q ? `${s.jenisLimbah.kode} ${s.jenisLimbah.nama} ${s.jenisKemasan} ${s.catatan ?? ""}`.toLowerCase().includes(q) : true));
  const pg = paginasi(rows, Number(str(sp.hal)) || 1, 10);
  const aktif = stok.filter((s) => s.status === "TERSIMPAN").map((s) => ({ ...s, st: statusMasaSimpan(now, s.tanggalDihasilkan, s.batasSimpan) }));

  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Stok TPS & Pengingat Batas Simpan" kode="P4" deskripsi="Catat limbah B3 yang dihasilkan. Batas waktu penyimpanan dihitung otomatis sesuai PP 22/2021 & Permen LHK P.56/2015." aksi={<LinkButton href="/referensi-aturan" variant="outline">Lihat aturan</LinkButton>} />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Item tersimpan" nilai={aktif.length} sub={berat(aktif.reduce((s, x) => s + x.beratKg, 0))} icon={<Warehouse />} />
        <Stat label="Lewat batas" nilai={aktif.filter((x) => x.st.level === "LEWAT").length} tone="danger" icon={<Warehouse />} />
        <Stat label="Segera (merah)" nilai={aktif.filter((x) => x.st.level === "MERAH").length} tone="danger" icon={<Warehouse />} />
        <Stat label="Perhatian (kuning)" nilai={aktif.filter((x) => x.st.level === "KUNING").length} tone="warning" icon={<Warehouse />} />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Catat limbah yang dihasilkan</CardTitle>
          <CardDescription>Gunakan satu entri per batch/kemasan sejenis.</CardDescription>
        </CardHeader>
        <CardContent>
          <StokForm jenis={jenis.map(({ id, kode, nama, kategori, sumber }) => ({ id, kode, nama, kategori, sumber }))} defaultTanggal={keInputDatetime(now)} />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Daftar stok di TPS</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="px-5">
            <Toolbar
              placeholder="Cari kode/nama limbah…"
              filters={[
                { name: "status", label: "Status", options: [{ value: "AKTIF", label: "Belum diserahkan" }, { value: "TERSIMPAN", label: "Tersimpan" }, { value: "DIAJUKAN", label: "Diajukan" }, { value: "DISERAHKAN", label: "Diserahkan" }] },
                { name: "level", label: "Warna", options: Object.entries(WARNA_LEVEL).map(([k, v]) => ({ value: k, label: v.label })) },
              ]}
            />
          </div>
          {pg.rows.length === 0 ? (
            <div className="p-5">
              <EmptyState icon={<Warehouse />} judul="Belum ada stok" deskripsi="Tambahkan limbah yang dihasilkan menggunakan form di atas." />
            </div>
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Jenis limbah</TH>
                  <TH>Berat / kemasan</TH>
                  <TH>Dihasilkan</TH>
                  <TH>Batas simpan</TH>
                  <TH className="min-w-48">Hitung mundur</TH>
                  <TH>Status</TH>
                  <TH></TH>
                </tr>
              </THead>
              <TBody>
                {pg.rows.map((s) => (
                  <TR key={s.id}>
                    <TD>
                      <KodeLimbah kode={s.jenisLimbah.kode} nama={s.jenisLimbah.nama} />
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <DaftarKarakteristik json={s.jenisLimbah.karakteristik} />
                        {s.disimpanDiPendingin ? (
                          <Badge variant="blue">
                            <Snowflake /> Pendingin
                          </Badge>
                        ) : null}
                      </div>
                      {s.catatan ? <p className="mt-1 text-xs text-muted-foreground">{s.catatan}</p> : null}
                    </TD>
                    <TD className="whitespace-nowrap">
                      {berat(s.beratKg)}
                      <p className="text-xs text-muted-foreground">
                        {s.jumlahKemasan} × {s.jenisKemasan}
                      </p>
                    </TD>
                    <TD className="whitespace-nowrap">{tanggalWaktu(s.tanggalDihasilkan)}</TD>
                    <TD className="whitespace-nowrap">
                      {tanggalWaktu(s.batasSimpan)}
                      <p className="text-xs text-muted-foreground">{s.batasSimpanHari} hari · timbulan {s.timbulanHarianKg} kg/hari</p>
                    </TD>
                    <TD>
                      {s.status === "DISERAHKAN" ? <span className="text-xs text-muted-foreground">Sudah diserahkan</span> : <Hitungmundur dihasilkan={s.tanggalDihasilkan.toISOString()} batas={s.batasSimpan.toISOString()} />}
                    </TD>
                    <TD>
                      <Badge variant={s.status === "TERSIMPAN" ? "gray" : s.status === "DIAJUKAN" ? "blue" : "green"}>{LABEL_STATUS_STOK[s.status]}</Badge>
                    </TD>
                    <TD>
                      {s.status === "TERSIMPAN" ? (
                        <div className="flex items-center gap-1">
                          <Link href={`/penghasil/permintaan/baru?stok=${s.id}`} className="inline-flex h-8 items-center gap-1 rounded-md bg-primary px-2.5 text-xs font-medium text-white hover:bg-primary-800">
                            <Truck className="size-3.5" /> Ajukan
                          </Link>
                          <ActionForm action={hapusStok} konfirmasi="Hapus stok ini?">
                            <input type="hidden" name="id" value={s.id} />
                            <SubmitButton variant="ghost" size="sm">
                              <Trash />
                            </SubmitButton>
                          </ActionForm>
                        </div>
                      ) : null}
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          )}
          <Pagination {...pg} basePath="/penghasil/stok" params={sp} />
        </CardContent>
      </Card>
    </div>
  );
}
