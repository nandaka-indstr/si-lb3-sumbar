import { NextResponse } from "next/server";
import { getSesi } from "@/lib/auth";
import { jalankanPemeriksaan } from "@/lib/server/pemeriksaan";

export const dynamic = "force-dynamic";

export async function POST() {
  const s = await getSesi();
  if (!s) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });
  try {
    const hasil = await jalankanPemeriksaan(new Date());
    return NextResponse.json(hasil);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Pemeriksaan gagal" }, { status: 500 });
  }
}
