import Link from "next/link";
import { Bell, ClipboardList, Search, TriangleExclamationPoint, Truck, Wallet, Warehouse } from "lucide-react";
import { wajibPenghasil } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { statusMasaSimpan, teksSisa } from "@/lib/domain/masaSimpan";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, EmptyState, LinkButton, PageHeader, Stat } from "@/components/ui";
import { KodeLimbah, StatusBadge, WARNA_LEVEL } from "@/components/badges";
import { Hitungmundur } from "@/components/Hitungmundur";
import { berat, relatif, rupiah, tanggal } from "@/lib/format";
import { LABEL_TIPE_PENGHASIL } from "@/lib/domain/konstanta";

export const metadata = { title: "Dasbor Penghasil" };

const AKTIF = ["DIAJUKAN", "DITERIMA", "DIJADWALKAN", "DIJEMPUT", "DALAM_PERJALANAN", "TIBA_DI_FASILITAS"];

export default async function DasborPenghasil() {
  const { sesi, penghasilId } = await wajibPenghasil();
  const now = new Date();
  const awalTahun = new Date(`${new Date(now.getTime() + 7 * 3600_000).getUTCFullYear()}-01-01T00:00:00+07:00`);
  const [ph, stok, aktif, tahunIni, notif] = await Promise.all([
    prisma.penghasil.findUniqueOrThrow({ where: { id: penghasilId }, include: { wilayah: true } }),
    prisma.stokTPS.findMany({ where: { penghasilId, status: "TERSIMPAN" }, include: { jenisLimbah: true }, orderBy: { batasSimpan: "asc" } }),
    prisma.permintaan.findMany({ where: { penghasilId, status: { in: AKTIF } }, include: { pengelola: true, items: true, penugasan: true }, orderBy: { diajukanAt: "desc" } }),
    prisma.permintaan.findMany({ where: { penghasilId, status: { in: ["SELESAI", "DIVERIFIKASI"] }, diajukanAt: { gte: awalTahun } }, include: { verifikasi: true } }),
    prisma.notifikasi.findMany({ where: { userId: sesi.userId }, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);
  const stokSt = stok.map((s) => ({ ...s, st: statusMasaSimpan(now, s.tanggalDihasilkan, s.batasSimpan) }));
  const segera = stokSt.filter((s) => s.st.level !== "HIJAU").sort((a, b) => a.st.sisaMs - b.st.sisaMs);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        judul={`Halo, ${ph.nama} 👋`}
        deskripsi={[LABEL_TIPE_PENGHASIL[ph.tipe], ph.sektor, ph.wilayah.nama].filter(Boolean).join(" · ")}
        aksi={
          <>
            <LinkButton href="/penghasil/cari" variant="outline">
              <Search /> Cari pengelola
            </LinkButton>
            <LinkButton href="/penghasil/permintaan/baru">
              <Truck /> Ajukan penjemputan
            </LinkButton>
          </>
        }
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Stok di TPS" nilai={stok.length} sub={berat(stok.reduce((a, s) => a + s.beratKg, 0))} icon={<Warehouse />} />
        <Stat label="Lewat / segera lewat batas" nilai={stokSt.filter((s) => s.st.level === "LEWAT" || s.st.level === "MERAH").length} sub="perlu segera dijemput" icon={<TriangleExclamationPoint />} tone="danger" />
        <Stat label="Permintaan aktif" nilai={aktif.length} icon={<ClipboardList />} />
        <Stat label="Setoran tahun ini" nilai={berat(tahunIni.reduce((a, p) => a + (p.verifikasi?.beratAktualKg ?? 0), 0))} sub={rupiah(tahunIni.reduce((a, p) => a + p.estimasiBiaya, 0))} icon={<Wallet />} />
      </div>
      <div className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TriangleExclamationPoint className="size-4 text-red-600" /> Segera lewat batas simpan
            </CardTitle>
            <CardDescription>Item berwarna merah/hitam wajib segera diserahkan ke pengelola berizin.</CardDescription>
          </CardHeader>
          <CardContent>
            {segera.length === 0 ? (
              <EmptyState judul="Semua stok masih aman" deskripsi="Tidak ada item yang mendekati batas simpan." />
            ) : (
              <ul className="divide-y">
                {segera.slice(0, 6).map((s) => (
                  <li key={s.id} className="flex flex-col gap-2 py-3 xl:flex-row xl:items-center">
                    <div className="min-w-0 flex-1">
                      <KodeLimbah kode={s.jenisLimbah.kode} nama={s.jenisLimbah.nama} />
                      <p className="text-xs text-muted-foreground">
                        {berat(s.beratKg)} · batas {tanggal(s.batasSimpan)} ({s.batasSimpanHari} hari)
                      </p>
                    </div>
                    <div className="w-full xl:w-52">
                      <Hitungmundur dihasilkan={s.tanggalDihasilkan.toISOString()} batas={s.batasSimpan.toISOString()} />
                    </div>
                    <LinkButton href={`/penghasil/permintaan/baru?stok=${s.id}`} size="sm" variant={s.st.level === "LEWAT" || s.st.level === "MERAH" ? "destructive" : "secondary"}>
                      <Truck /> Ajukan penjemputan
                    </LinkButton>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Bell className="size-4" /> Notifikasi terbaru
            </CardTitle>
            <Link href="/notifikasi" className="text-xs text-primary hover:underline">
              Semua
            </Link>
          </CardHeader>
          <CardContent>
            <ul className="space-y-3">
              {notif.map((n) => (
                <li key={n.id} className="text-sm">
                  <Link href={`/api/notifikasi/${n.id}/buka`} prefetch={false} className="hover:underline">
                    <span className={n.dibaca ? "" : "font-semibold"}>{n.judul}</span>
                  </Link>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{n.pesan}</p>
                  <p className="text-[11px] text-muted-foreground">{relatif(n.createdAt)}</p>
                </li>
              ))}
              {!notif.length ? <li className="text-sm text-muted-foreground">Belum ada notifikasi.</li> : null}
            </ul>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Permintaan aktif</CardTitle>
        </CardHeader>
        <CardContent>
          {aktif.length === 0 ? (
            <EmptyState judul="Tidak ada permintaan aktif" aksi={<LinkButton href="/penghasil/permintaan/baru" size="sm">Ajukan penjemputan</LinkButton>} />
          ) : (
            <ul className="divide-y">
              {aktif.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                  <Link href={`/penghasil/permintaan/${p.id}`} className="font-mono text-xs font-semibold text-primary hover:underline">
                    {p.kode}
                  </Link>
                  <StatusBadge status={p.status} />
                  <span>{p.pengelola.nama}</span>
                  <span className="text-muted-foreground">{berat(p.items.reduce((a, i) => a + i.beratKgDiminta, 0))}</span>
                  <span className="ml-auto text-xs text-muted-foreground">jemput {tanggal(p.penugasan?.tanggalJemput ?? p.tanggalDiminta)}</span>
                  {p.status === "DALAM_PERJALANAN" ? <Badge variant="yellow">Lacak</Badge> : null}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        Warna status: {Object.values(WARNA_LEVEL).map((w) => w.label).join(" · ")}. {stokSt[0] ? `Item terdekat: ${teksSisa(stokSt[0].st.sisaMs)}.` : ""}
      </p>
    </div>
  );
}
