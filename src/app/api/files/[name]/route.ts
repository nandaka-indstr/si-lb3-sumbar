import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getSesi } from "@/lib/auth";
import { DIR_UPLOAD } from "@/lib/server/upload";

const MIME: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", png: "image/png" };

export async function GET(_req: Request, ctx: { params: Promise<{ name: string }> }) {
  if (!(await getSesi())) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });
  const { name } = await ctx.params;
  if (!/^[\w.-]+$/.test(name)) return NextResponse.json({ error: "Nama file tidak valid" }, { status: 400 });
  try {
    const buf = await readFile(path.join(DIR_UPLOAD, name));
    const ext = name.split(".").pop() ?? "";
    return new NextResponse(new Uint8Array(buf), { headers: { "Content-Type": MIME[ext] ?? "application/octet-stream", "Cache-Control": "private, max-age=3600" } });
  } catch {
    return NextResponse.json({ error: "File tidak ditemukan" }, { status: 404 });
  }
}
