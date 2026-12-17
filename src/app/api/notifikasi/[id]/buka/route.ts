import { NextResponse, type NextRequest } from "next/server";
import { getSesi } from "@/lib/auth";
import { prisma } from "@/lib/db";

/** Tandai notifikasi dibaca lalu arahkan ke tautannya. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const s = await getSesi();
  if (!s) return NextResponse.redirect(new URL("/login", req.url));
  const { id } = await ctx.params;
  const n = await prisma.notifikasi.findFirst({ where: { id: Number(id), userId: s.userId } });
  if (!n) return NextResponse.redirect(new URL("/notifikasi", req.url));
  await prisma.notifikasi.update({ where: { id: n.id }, data: { dibaca: true } });
  const link = n.link && n.link.startsWith("/") ? n.link : "/notifikasi";
  return NextResponse.redirect(new URL(link, req.url));
}
