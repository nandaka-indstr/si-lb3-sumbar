import Link from "next/link";
import { ScanLine, ShieldX } from "lucide-react";
import { wajibPengelola } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { manifesDariToken } from "@/lib/server/qr";
import { ambilPermintaanLengkap, jumlahKemasan, totalBerat } from "@/lib/server/permintaan";
import { Alert, Card, CardContent, CardHeader, CardTitle, DL, LinkButton, PageHeader } from "@/components/ui";
import { StatusBadge } from "@/components/badges";
import { ItemTabel } from "@/components/permintaan/Detail";
import { QrScanner } from "@/components/qr/QrScanner";
import { berat, tanggal, tanggalWaktu } from "@/lib/format";
import { str } from "@/lib/utils";
import { JemputForm } from "./JemputForm";

export const metadata = { title: "Scan QR Serah Terima" };

export default async function ScanPengelola({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { pengelolaId } = await wajibPengelola();
  const sp = await searchParams;
  const token = str(sp.token);
  const siap = await prisma.permintaan.findMany({ where: { pengelolaId, status: "DIJADWALKAN" }, include: { penghasil: true, penugasan: { include: { kendaraan: true } } }, orderBy: { tanggalDiminta: "asc" }, take: 8 });

  let isi: React.ReactNode = null;
  if (token) {
    const r = await manifesDariToken(token);
    if ("error" in r) {
      isi = <Tolak pesan={r.error ?? "Token tidak valid"} />;
    } else {
      const p = await ambilPermintaanLengkap(r.manifes.permintaanId);
      if (!p) isi = <Tolak pesan="Permintaan tidak ditemukan." />;
      else if (p.pengelolaId !== pengelolaId) isi = <Tolak pesan="QR ini milik order pengelola lain. Scan ditolak." />;
      else if (p.status !== "DIJADWALKAN")
        isi = (
          <Tolak pesan={`Scan #1 (penjemputan) hanya berlaku untuk order DIJADWALKAN. Status ${p.kode} saat ini: ${p.status}.`}>
            <LinkButton href={`/pengelola/order/${p.id}`} size="sm" variant="outline" className="mt-2">
              Buka order
            </LinkButton>
          </Tolak>
        );
      else
        isi = (
          <div className="flex flex-col gap-4">
            <Alert variant="success">
              <ScanLine />
              <span>
                QR sah (tanda tangan HMAC cocok). Manifes <b className="font-mono">{r.manifes.nomor}</b> untuk order <b className="font-mono">{p.kode}</b>.
              </span>
            </Alert>
            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Data permintaan</CardTitle>
                </CardHeader>
                <CardContent>
                  <DL
                    items={[
                      ["Penghasil", p.penghasil.nama],
                      ["Alamat", p.penghasil.alamat],
                      ["Jadwal", p.penugasan ? `${tanggal(p.penugasan.tanggalJemput)} · ${p.penugasan.kendaraan.nopol}` : "-"],
                      ["Berat diminta", berat(totalBerat(p))],
                      ["Kemasan", `${jumlahKemasan(p)} kemasan`],
                      ["Status", <StatusBadge key="s" status={p.status} />],
                    ]}
                  />
                </CardContent>
              </Card>
              <Card className="border-primary">
                <CardHeader>
                  <CardTitle>Isian aktual (timbang di lokasi)</CardTitle>
                </CardHeader>
                <CardContent>
                  <JemputForm token={r.token} beratDiminta={totalBerat(p)} kemasanDiminta={jumlahKemasan(p)} />
                </CardContent>
              </Card>
            </div>
            <Card>
              <CardContent className="p-0">
                <ItemTabel p={p} />
              </CardContent>
            </Card>
          </div>
        );
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="Scan QR Serah Terima #1 (Penjemputan)" kode="K2" deskripsi="Petugas memindai QR yang ditampilkan penghasil di halaman detail permintaan. Bisa juga dengan memasukkan token secara manual." />
      {isi}
      {!token || isi === null ? null : (
        <Link href="/pengelola/scan" className="text-sm text-primary underline">
          Scan QR lain
        </Link>
      )}
      {!token ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Pemindai</CardTitle>
            </CardHeader>
            <CardContent>
              <QrScanner targetPath="/pengelola/scan" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Order siap dijemput</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y text-sm">
                {siap.map((p) => (
                  <li key={p.id} className="py-2">
                    <Link href={`/pengelola/order/${p.id}`} className="font-mono text-xs font-semibold text-primary hover:underline">
                      {p.kode}
                    </Link>{" "}
                    · {p.penghasil.nama}
                    <p className="text-xs text-muted-foreground">
                      {p.penugasan ? `${tanggal(p.penugasan.tanggalJemput)} · ${p.penugasan.kendaraan.nopol}${p.penugasan.etaJemput ? ` · ETA ${tanggalWaktu(p.penugasan.etaJemput)}` : ""}` : ""}
                    </p>
                  </li>
                ))}
                {!siap.length ? <li className="py-2 text-muted-foreground">Tidak ada order berstatus DIJADWALKAN.</li> : null}
              </ul>
              <p className="mt-3 text-xs text-muted-foreground">Untuk demo: buka detail permintaan di akun penghasil, salin token di bawah QR, lalu tempel di input token manual.</p>
            </CardContent>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

function Tolak({ pesan, children }: { pesan: string; children?: React.ReactNode }) {
  return (
    <Alert variant="error">
      <ShieldX />
      <div>
        <b>Scan ditolak.</b> {pesan}
        {children}
      </div>
    </Alert>
  );
}
