import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, Route } from "lucide-react";
import { wajibPengelola } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { utilisasiArmada } from "@/lib/domain/kapasitas";
import { LABEL_JENIS_KENDARAAN } from "@/lib/domain/konstanta";
import { Card, CardContent, CardHeader, CardTitle, EmptyState, LinkButton, PageHeader, Progress, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { StatusBadge } from "@/components/badges";
import { berat, hariNama, jam, persen, tanggal } from "@/lib/format";
import { awalHari, awalMinggu, dariHariKey, hariKey, tambahHari } from "@/lib/waktu";
import { cn, str } from "@/lib/utils";

export const metadata = { title: "Jadwal Penjemputan" };

export default async function JadwalPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { pengelolaId } = await wajibPengelola();
  const sp = await searchParams;
  const now = new Date();
  const acuan = str(sp.minggu) ? dariHariKey(str(sp.minggu)) : now;
  const senin = awalMinggu(acuan);
  const hari = Array.from({ length: 7 }, (_, i) => tambahHari(senin, i));
  const [kendaraan, tugas, belum] = await Promise.all([
    prisma.kendaraan.findMany({ where: { pengelolaId }, orderBy: { nopol: "asc" } }),
    prisma.penugasan.findMany({
      where: { tanggalJemput: { gte: senin, lt: tambahHari(senin, 7) }, permintaan: { pengelolaId, status: { notIn: ["DIBATALKAN", "DITOLAK"] } } },
      include: { permintaan: { include: { penghasil: true, items: true } }, pengemudi: true, petugas: true, kendaraan: true },
      orderBy: [{ tanggalJemput: "asc" }, { urutanRute: "asc" }, { etaJemput: "asc" }],
    }),
    prisma.permintaan.findMany({ where: { pengelolaId, status: "DITERIMA" }, include: { penghasil: true, items: true }, orderBy: { tanggalDiminta: "asc" } }),
  ]);
  const kapTotal = kendaraan.filter((k) => k.status !== "PERAWATAN").reduce((s, k) => s + k.kapasitasKg, 0);
  const beratTugas = (t: (typeof tugas)[number]) => t.permintaan.items.reduce((s, i) => s + i.beratKgDiminta, 0);
  const keyHariIni = hariKey(now);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        judul="Pengelolaan Jadwal Penjemputan"
        kode="K4"
        deskripsi="Kalender mingguan per kendaraan. Penugasan dibuat di halaman detail order (form penugasan + saran otomatis)."
        aksi={
          <LinkButton href={`/pengelola/rute?tanggal=${hariKey(tambahHari(now, 1))}`} variant="outline">
            <Route /> Optimasi rute
          </LinkButton>
        }
      />
      {belum.length ? (
        <Card className="border-violet-300">
          <CardHeader>
            <CardTitle>Order diterima, belum dijadwalkan ({belum.length})</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y text-sm">
              {belum.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 py-2">
                  <span className="font-mono text-xs font-semibold">{p.kode}</span>
                  <span>{p.penghasil.nama}</span>
                  <span className="text-muted-foreground">{berat(p.items.reduce((s, i) => s + i.beratKgDiminta, 0))}</span>
                  <span className="text-muted-foreground">diminta {tanggal(p.tanggalDiminta)}</span>
                  <LinkButton href={`/pengelola/order/${p.id}`} size="sm" className="ml-auto">
                    Jadwalkan
                  </LinkButton>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <CalendarDays className="size-4" /> Minggu {tanggal(senin)} – {tanggal(tambahHari(senin, 6))}
          </CardTitle>
          <div className="flex gap-1">
            <Link href={`/pengelola/jadwal?minggu=${hariKey(tambahHari(senin, -7))}`} className="rounded-md border p-1.5 hover:bg-muted" aria-label="Minggu sebelumnya">
              <ChevronLeft className="size-4" />
            </Link>
            <Link href="/pengelola/jadwal" className="rounded-md border px-2 py-1 text-xs hover:bg-muted">
              Minggu ini
            </Link>
            <Link href={`/pengelola/jadwal?minggu=${hariKey(tambahHari(senin, 7))}`} className="rounded-md border p-1.5 hover:bg-muted" aria-label="Minggu berikutnya">
              <ChevronRight className="size-4" />
            </Link>
          </div>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-xs">
            <thead>
              <tr>
                <th className="w-36 border-b p-2 text-left text-muted-foreground">Kendaraan</th>
                {hari.map((h) => (
                  <th key={h.toISOString()} className={cn("border-b p-2 text-left font-medium", hariKey(h) === keyHariIni && "bg-primary-50 text-primary-800")}>
                    {hariNama(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {kendaraan.map((k) => (
                <tr key={k.id} className="align-top">
                  <td className="border-b p-2">
                    <p className="font-mono font-semibold">{k.nopol}</p>
                    <p className="text-muted-foreground">
                      {LABEL_JENIS_KENDARAAN[k.jenis]} · {berat(k.kapasitasKg)}
                    </p>
                  </td>
                  {hari.map((h) => {
                    const isi = tugas.filter((t) => t.kendaraanId === k.id && hariKey(t.tanggalJemput) === hariKey(h));
                    const muatan = isi.reduce((s, t) => s + beratTugas(t), 0);
                    const u = (muatan / k.kapasitasKg) * 100;
                    return (
                      <td key={h.toISOString()} className={cn("border-b border-l p-1.5", hariKey(h) === keyHariIni && "bg-primary-50/40")}>
                        {isi.length ? (
                          <div className="flex flex-col gap-1">
                            {isi.map((t) => (
                              <Link key={t.id} href={`/pengelola/order/${t.permintaanId}`} className="block rounded border border-primary-100 bg-white p-1 hover:border-primary">
                                <span className="flex items-center justify-between gap-1">
                                  <span className="font-mono font-semibold">{t.urutanRute ? `#${t.urutanRute} ` : ""}{t.permintaan.kode.slice(-5)}</span>
                                  <span className="text-muted-foreground">{t.etaJemput ? jam(t.etaJemput) : ""}</span>
                                </span>
                                <span className="block truncate">{t.permintaan.penghasil.nama}</span>
                                <span className="text-muted-foreground">{berat(beratTugas(t))}</span>
                              </Link>
                            ))}
                            <Progress value={u} className="h-1" barClassName={u > 100 ? "bg-red-500" : u > 80 ? "bg-amber-500" : "bg-primary"} />
                            <span className="text-[10px] text-muted-foreground">{persen(u, 0)} kapasitas</span>
                          </div>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr>
                <td className="p-2 font-medium">Utilisasi armada</td>
                {hari.map((h) => {
                  const muatan = tugas.filter((t) => hariKey(t.tanggalJemput) === hariKey(h)).reduce((s, t) => s + beratTugas(t), 0);
                  return (
                    <td key={h.toISOString()} className="border-l p-2 font-semibold">
                      {persen(utilisasiArmada(kapTotal, muatan), 0)}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Daftar penugasan minggu ini</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {!tugas.length ? (
            <div className="p-4">
              <EmptyState judul="Belum ada penugasan pada minggu ini" />
            </div>
          ) : (
            <Table>
              <THead>
                <tr>
                  <TH>Tanggal</TH>
                  <TH>ETA</TH>
                  <TH>Order</TH>
                  <TH>Penghasil</TH>
                  <TH>Kendaraan</TH>
                  <TH>Pengemudi / petugas</TH>
                  <TH className="text-right">Berat</TH>
                  <TH>Status</TH>
                </tr>
              </THead>
              <TBody>
                {tugas.map((t) => (
                  <TR key={t.id}>
                    <TD className="whitespace-nowrap">{tanggal(t.tanggalJemput)}</TD>
                    <TD>{t.etaJemput ? jam(t.etaJemput) : "-"}</TD>
                    <TD>
                      <Link href={`/pengelola/order/${t.permintaanId}`} className="font-mono text-xs text-primary hover:underline">
                        {t.permintaan.kode}
                      </Link>
                    </TD>
                    <TD>{t.permintaan.penghasil.nama}</TD>
                    <TD className="font-mono text-xs">{t.kendaraan.nopol}</TD>
                    <TD className="text-xs">
                      {t.pengemudi.nama} / {t.petugas.nama}
                    </TD>
                    <TD className="text-right">{berat(beratTugas(t))}</TD>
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
      <p className="text-xs text-muted-foreground">Hari ini: {tanggal(awalHari(now))}</p>
    </div>
  );
}
