"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { BERANDA_PERAN, buatTokenSesi, COOKIE_SESI } from "@/lib/session";
import { jalankanPemeriksaan } from "@/lib/server/pemeriksaan";
import type { Peran } from "@/lib/domain/konstanta";
import type { HasilAksi } from "@/lib/utils";

const skema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi"),
  next: z.string().optional(),
});

export async function loginAction(_prev: HasilAksi, fd: FormData): Promise<HasilAksi> {
  const parsed = skema.safeParse({ email: fd.get("email"), password: fd.get("password"), next: fd.get("next") ?? undefined });
  if (!parsed.success) return { ok: false, pesan: parsed.error.issues.map((i) => i.message).join("\n") };
  const user = await prisma.user.findUnique({ where: { email: parsed.data.email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(parsed.data.password, user.passwordHash))) return { ok: false, pesan: "Email atau password salah." };
  const token = await buatTokenSesi({ userId: user.id, peran: user.peran as Peran, nama: user.nama, penghasilId: user.penghasilId, pengelolaId: user.pengelolaId });
  const c = await cookies();
  c.set(COOKIE_SESI, token, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 12 * 3600 });
  try {
    await jalankanPemeriksaan(new Date(), true);
  } catch (e) {
    console.error("Pemeriksaan saat login gagal", e);
  }
  const tujuan = parsed.data.next && parsed.data.next.startsWith("/") && !parsed.data.next.startsWith("//") ? parsed.data.next : BERANDA_PERAN[user.peran as Peran];
  redirect(tujuan);
}

export async function logoutAction() {
  const c = await cookies();
  c.delete(COOKIE_SESI);
  redirect("/login");
}
