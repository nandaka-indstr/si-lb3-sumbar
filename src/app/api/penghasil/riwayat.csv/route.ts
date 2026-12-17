import { NextResponse, type NextRequest } from "next/server";
import { getSesi } from "@/lib/auth";
import { riwayatPermintaan } from "@/lib/server/riwayat";
import { LABEL_STATUS, type StatusPermintaan } from "@/lib/domain/konstanta";
import { keCsv } from "@/lib/utils";
import { hariKey } from "@/lib/waktu";

export async function GET(req: NextRequest) {
  const s = await getSesi();
  if (!s || s.peran !== "PENGHASIL") return NextResponse.json({ error: "Tidak berhak" }, { status: 403 });
  const sp = Object.fromEntries(req.nextUrl.searchParams.entries());
  const rows = await riwayatPermintaan({ penghasilId: s.penghasilId! }, sp);
  const csv = keCsv(
    ["Kode", "No. Manifes", "Tanggal diajukan", "Pengelola", "Jenis limbah", "Berat diminta (kg)", "Berat akhir (kg)", "Biaya (Rp)", "Status", "Hasil verifikasi", "Status akhir"],
    rows.map((r) => [r.kode, r.manifes?.nomor ?? "", hariKey(r.diajukanAt), r.pengelola.nama, r.kodeJenis.join(" "), r.beratDiminta, r.beratAkhir, Math.round(r.estimasiBiaya), LABEL_STATUS[r.status as StatusPermintaan] ?? r.status, r.verifikasi?.hasil ?? "", r.statusAkhir]),
  );
  return new NextResponse(csv, {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="riwayat-setoran-${hariKey(new Date())}.csv"` },
  });
}
