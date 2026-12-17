import Link from "next/link";
import { CalendarDays, ClipboardList, Inbox, Map, Route, ScanLine, TriangleExclamationPoint, Truck } from "lucide-react";
import { wajibPengelola } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cekKelayakanPersonel, statusDokumen, utilisasiArmada } from "@/lib/domain/kapasitas";
import { LABEL_JENIS_DOKUMEN } from "@/lib/domain/konstanta";
import { sertifikasiAktif, statusEfektif } from "@/lib/domain/sertifikasi";
import { Alert, Card, CardContent, CardHeader, CardTitle, EmptyState, LinkButton, PageHeader, Stat } from "@/components/ui";
import { DokumenBadge, StatusBadge } from "@/components/badges";
import { berat, persen, relatif, tanggal } from "@/lib/format";
import { awalHari, hariKey, tambahHari } from "@/lib/waktu";

export const metadata = { title: "Dasbor Pengelola" };

export default async function DasborPengelola() {
  const { pengelolaId } = await wajibPengelola();
  const now = new Date();
  const besok = tambahHari(awalHari(now), 1);
  const [pg, hitung, baru, kendaraan, personel, tugasBesok, aktif] = await Promise.all([
    prisma.pengelola.findUniqueOrThrow({ where: { id: pengelolaId }, include: { wilayah: true, sertifikasi: true } }),
    prisma.permintaan.groupBy({ by: ["status"], where: { pengelolaId }, _count: true }),
    prisma.permintaan.findMany({ where: { pengelolaId, status: "DIAJUKAN" }, include: { penghasil: true, items: true }, orderBy: { diajukanAt: "desc" }, take: 5 }),
    prisma.kendaraan.findMany({ where: { pengelolaId } }),
    prisma.personel.findMany({ where: { pengelolaId }, include: { dokumen: true } }),
    prisma.penugasan.findMany({ where: { tanggalJemput: { gte: besok, lt: tambahHari(besok, 1) }, permintaan: { pengelolaId, status: "DIJADWALKAN" } }, include: { permintaan: { include: { items: true } } } }),
    prisma.permintaan.findMany({ where: { pengelolaId, status: { in: ["DIJEMPUT", "DALAM_PERJALANAN", "TIBA_DI_FASILITAS"] } }, include: { penghasil: true, penugasan: { include: { kendaraan: true } } } }),
  ]);
  const sertAktif = sertifikasiAktif(pg.sertifikasi, now);
  const sertMenunggu = pg.sertifikasi.filter((x) => statusEfektif(x, now) === "MENUNGGU").length;
  const n = (s: string) => hitung.find((h) => h.status === s)?._count ?? 0;
  const kap = kendaraan.filter((k) => k.status !== "PERAWATAN").reduce((s, k) => s + k.kapasitasKg, 0);
  const muatanBesok = tugasBesok.reduce((s, t) => s + t.permintaan.items.reduce((a, i) => a + i.beratKgDiminta, 0), 0);
  const peringatanDok = personel.flatMap((p) => p.dokumen.map((d) => ({ p, d, st: statusDokumen(d.berlakuSampai, now) }))).filter((x) => x.st.status !== "BERLAKU");
  const peringatanKend = kendaraan.map((k) => ({ k, st: statusDokumen(k.izinAngkutBerlakuSampai, now) })).filter((x) => x.st.status !== "BERLAKU");
  const tidakLayak = personel.filter((p) => cekKelayakanPersonel(p, now).length > 0);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        judul={`Halo, tim ${pg.nama} 🚚`}
        deskripsi={`Pengelola limbah B3 · ${pg.wilayah.nama} · ${sertAktif.length ? `${sertAktif.length} sertifikasi aktif` : "belum ada sertifikasi aktif"}`}
        aksi={
          <>
            <LinkButton href="/pengelola/scan" variant="outline">
              <ScanLine /> Scan QR
            </LinkButton>
            <LinkButton href={`/pengelola/rute?tanggal=${hariKey(besok)}`}>
              <Route /> Optimasi rute besok
            </LinkButton>
          </>
        }
      />
      {!sertAktif.length ? (
        <Alert variant="warning">
          <TriangleExclamationPoint />
          <div className="flex-1">
            <p className="font-medium">Belum ada sertifikasi aktif</p>
            <p>
              Perusahaan Anda belum tampil di pencarian penghasil sampai minimal satu sertifikasi diverifikasi DLH dan masih berlaku.
              {sertMenunggu ? ` ${sertMenunggu} sertifikasi sedang menunggu verifikasi.` : ""}{" "}
              <Link href="/pengelola/sertifikasi" className="font-semibold underline">
                Kelola sertifikasi
              </Link>
            </p>
          </div>
        </Alert>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Permintaan baru" nilai={n("DIAJUKAN")} sub="menunggu diterima/ditolak" icon={<Inbox />} tone={n("DIAJUKAN") ? "warning" : "default"} />
        <Stat label="Perlu dijadwalkan" nilai={n("DITERIMA")} sub={`${n("DIJADWALKAN")} sudah terjadwal`} icon={<CalendarDays />} />
        <Stat label="Sedang berjalan" nilai={n("DIJEMPUT") + n("DALAM_PERJALANAN") + n("TIBA_DI_FASILITAS")} sub="dijemput · perjalanan · tiba" icon={<Truck />} />
        <Stat label="Utilisasi armada besok" nilai={persen(utilisasiArmada(kap, muatanBesok))} sub={`${berat(muatanBesok)} dari ${berat(kap)}`} icon={<ClipboardList />} />
      </div>
      {peringatanDok.length || peringatanKend.length ? (
        <Alert variant="warning">
          <TriangleExclamationPoint />
          <div className="flex-1">
            <p className="font-medium">Peringatan dokumen ({peringatanDok.length + peringatanKend.length})</p>
            <ul className="mt-1 space-y-0.5">
              {peringatanDok.map(({ p, d, st }) => (
                <li key={d.id}>
                  <Link href={`/pengelola/personel/${p.id}`} className="underline">
                    {p.nama}
                  </Link>{" "}
                  — {LABEL_JENIS_DOKUMEN[d.jenis]} <DokumenBadge status={st.status} sisaHari={st.sisaHari} />
                </li>
              ))}
              {peringatanKend.map(({ k, st }) => (
                <li key={k.id}>
                  <Link href="/pengelola/kendaraan" className="underline">
                    {k.nopol}
                  </Link>{" "}
                  — izin angkut {tanggal(k.izinAngkutBerlakuSampai)} <DokumenBadge status={st.status} sisaHari={st.sisaHari} />
                </li>
              ))}
            </ul>
            {tidakLayak.length ? <p className="mt-1 text-xs">{tidakLayak.length} personel tidak dapat ditugaskan karena dokumen kedaluwarsa.</p> : null}
          </div>
        </Alert>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Permintaan baru</CardTitle>
            <Link href="/pengelola/order" className="text-xs text-primary hover:underline">
              Ke inbox
            </Link>
          </CardHeader>
          <CardContent>
            {!baru.length ? (
              <EmptyState judul="Tidak ada permintaan baru" />
            ) : (
              <ul className="divide-y text-sm">
                {baru.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-2 py-2">
                    <Link href={`/pengelola/order/${p.id}`} className="font-mono text-xs font-semibold text-primary hover:underline">
                      {p.kode}
                    </Link>
                    <span>{p.penghasil.nama}</span>
                    <span className="text-muted-foreground">{berat(p.items.reduce((s, i) => s + i.beratKgDiminta, 0))}</span>
                    <span className="ml-auto text-xs text-muted-foreground">{relatif(p.diajukanAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>Order berjalan</CardTitle>
            <Link href="/pengelola/armada" className="flex items-center gap-1 text-xs text-primary hover:underline">
              <Map className="size-3" /> Peta armada
            </Link>
          </CardHeader>
          <CardContent>
            {!aktif.length ? (
              <EmptyState judul="Tidak ada order berjalan" />
            ) : (
              <ul className="divide-y text-sm">
                {aktif.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-2 py-2">
                    <Link href={`/pengelola/order/${p.id}`} className="font-mono text-xs font-semibold text-primary hover:underline">
                      {p.kode}
                    </Link>
                    <StatusBadge status={p.status} />
                    <span>{p.penghasil.nama}</span>
                    <span className="ml-auto font-mono text-xs">{p.penugasan?.kendaraan.nopol}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
