import Link from "next/link";
import { CircleCheck, CircleX, ScanLine, ShieldX } from "lucide-react";
import { wajibDlh } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { manifesDariToken } from "@/lib/server/qr";
import { ambilPermintaanLengkap, jumlahKemasan, totalBerat } from "@/lib/server/permintaan";
import { Alert, Card, CardContent, CardHeader, CardTitle, LinkButton, PageHeader, TBody, TD, TH, THead, TR, Table } from "@/components/ui";
import { StatusBadge, StatusManifesBadge } from "@/components/badges";
import { QrScanner } from "@/components/qr/QrScanner";
import { LABEL_KONDISI } from "@/lib/domain/konstanta";
import { berat, tanggalWaktu } from "@/lib/format";
import { str } from "@/lib/utils";
import { TerimaForm } from "./TerimaForm";

export const metadata = { title: "Scan QR Penerimaan" };

function Cocok({ ok }: { ok: boolean }) {
  return ok ? <CircleCheck className="size-4 text-emerald-600" /> : <CircleX className="size-4 text-red-600" />;
}

export default async function ScanDlh({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await wajibDlh();
  const sp = await searchParams;
  const token = str(sp.token);
  const tiba = await prisma.permintaan.findMany({ where: { status: "TIBA_DI_FASILITAS" }, include: { penghasil: true, penugasan: { include: { kendaraan: true } }, manifes: true }, orderBy: { tibaAt: "asc" } });

  let isi: React.ReactNode = null;
  if (token) {
    const r = await manifesDariToken(token);
    if ("error" in r) isi = <Tolak pesan={r.error ?? "Token tidak valid"} />;
    else {
      const p = await ambilPermintaanLengkap(r.manifes.permintaanId);
      if (!p) isi = <Tolak pesan="Permintaan tidak ditemukan." />;
      else if (p.status === "DALAM_PERJALANAN") isi = <Tolak pesan={`Kendaraan ${p.penugasan?.kendaraan.nopol} untuk ${p.kode} belum tiba di fasilitas (masih dalam perjalanan).`} />;
      else if (p.status !== "TIBA_DI_FASILITAS")
        isi = (
          <Tolak pesan={`Scan #2 (penerimaan) hanya untuk kendaraan berstatus TIBA_DI_FASILITAS. Status ${p.kode}: ${p.status}.`}>
            {p.serahTerima.some((x) => x.tahap === "PENERIMAAN") ? (
              <LinkButton href={`/dlh/verifikasi/${p.id}`} size="sm" variant="outline" className="mt-2">
                Lihat verifikasi
              </LinkButton>
            ) : null}
          </Tolak>
        );
      else {
        const st1 = p.serahTerima.find((x) => x.tahap === "PENJEMPUTAN");
        const pj = p.perjalanan;
        const cek = [
          { label: "Tanda tangan QR (HMAC)", nilai: "Valid", ok: true },
          { label: "Status manifes", nilai: <StatusManifesBadge key="m" status={r.manifes.status} />, ok: r.manifes.status === "DISETUJUI_PENGIRIM" },
          { label: "Kendaraan pada manifes = kendaraan tiba", nilai: `${p.penugasan?.kendaraan.nopol ?? "-"} / ${pj?.kendaraan.nopol ?? "-"}`, ok: !!pj && pj.kendaraanId === p.penugasan?.kendaraanId },
          { label: "Fasilitas tujuan", nilai: pj?.fasilitas.nama ?? "-", ok: !!pj },
          { label: "Serah terima #1 tercatat", nilai: st1 ? `${berat(st1.beratTerukurKg)} · ${st1.jumlahKemasan} kemasan · ${LABEL_KONDISI[st1.kondisiKemasan]}` : "Tidak ada", ok: !!st1 },
          { label: "Waktu tiba", nilai: tanggalWaktu(p.tibaAt), ok: !!p.tibaAt },
        ];
        isi = (
          <div className="flex flex-col gap-4">
            <Alert variant="success">
              <ScanLine />
              <span>
                QR sah. Manifes <b className="font-mono">{r.manifes.nomor}</b> · {p.kode} · {p.penghasil.nama} → diangkut {p.pengelola.nama}.
              </span>
            </Alert>
            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle>Pencocokan data pengangkutan</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <THead>
                      <tr>
                        <TH>Pemeriksaan</TH>
                        <TH>Data</TH>
                        <TH></TH>
                      </tr>
                    </THead>
                    <TBody>
                      {cek.map((c) => (
                        <TR key={c.label}>
                          <TD className="text-muted-foreground">{c.label}</TD>
                          <TD>{c.nilai}</TD>
                          <TD>
                            <Cocok ok={c.ok} />
                          </TD>
                        </TR>
                      ))}
                    </TBody>
                  </Table>
                </CardContent>
              </Card>
              <Card className="border-primary">
                <CardHeader>
                  <CardTitle>Data penerimaan</CardTitle>
                </CardHeader>
                <CardContent>
                  <TerimaForm token={r.token} berat={st1?.beratTerukurKg ?? totalBerat(p)} kemasan={st1?.jumlahKemasan ?? jumlahKemasan(p)} />
                </CardContent>
              </Card>
            </div>
          </div>
        );
      }
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader judul="QR Transaksi — Serah Terima #2 (Penerimaan)" kode="D5" deskripsi="Pengemudi menunjukkan QR manifes; petugas DLH memindai untuk mencocokkan data pengangkutan dengan penerimaan." />
      {isi}
      {token ? (
        <Link href="/dlh/scan" className="text-sm text-primary underline">
          Scan QR lain
        </Link>
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Pemindai</CardTitle>
            </CardHeader>
            <CardContent>
              <QrScanner targetPath="/dlh/scan" />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Kendaraan tiba ({tiba.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="divide-y text-sm">
                {tiba.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-2 py-2">
                    <span className="font-mono text-xs font-semibold">{p.kode}</span>
                    <StatusBadge status={p.status} />
                    <span>{p.penghasil.nama}</span>
                    <span className="font-mono text-xs">{p.penugasan?.kendaraan.nopol}</span>
                    <span className="w-full text-xs text-muted-foreground">
                      Token (demo): <code className="select-all">{p.manifes?.qrToken}</code>
                    </span>
                  </li>
                ))}
                {!tiba.length ? <li className="py-2 text-muted-foreground">Belum ada kendaraan yang tiba.</li> : null}
              </ul>
            </CardContent>
          </Card>
        </div>
      )}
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
