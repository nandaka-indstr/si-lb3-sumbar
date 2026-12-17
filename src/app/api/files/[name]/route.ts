import { NextResponse } from "next/server";
import { getSesi } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  if (!(await getSesi())) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });
  const { name } = await ctx.params;
  if (!/^[\w.-]+$/.test(name)) return NextResponse.json({ error: "Nama file tidak valid" }, { status: 400 });
  const f = await prisma.berkas.findUnique({ where: { kunci: name } });
  if (!f) return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });
  return new NextResponse(new Uint8Array(f.data), {
    headers: {
      "Content-Type": f.mime,
      "Content-Disposition": `inline; filename="${f.nama.replace(/[^\w.\- ]/g, "_")}"`,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, max-age=3600",
    },
  });
}
