"use server";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { BERANDA_PERAN, COOKIE_SESI } from "@/lib/session";
import { jalankanPemeriksaan } from "@/lib/server/pemeriksaan";
import { catatPercobaan, hapusPercobaan, ipKlien, terlaluBanyak } from "@/lib/server/batasPercobaan";
import { masukkanSesi } from "@/lib/server/sesiCookie";
import type { Peran } from "@/lib/domain/konstanta";
import type { HasilAksi } from "@/lib/utils";

const skema = z.object({
  email: z.string().trim().max(120).email("Format email tidak valid"),
  password: z.string().min(1, "Password wajib diisi").max(200),
  next: z.string().max(300).optional(),
});

// Hash dummy agar waktu respons sama ketika email tidak terdaftar (mencegah enumerasi akun).
const HASH_DUMMY = bcrypt.hashSync("hash-dummy-tidak-pernah-cocok", 10);

export async function loginAction(_prev: HasilAksi, fd: FormData): Promise<HasilAksi> {
  const parsed = skema.safeParse({ email: fd.get("email"), password: fd.get("password"), next: fd.get("next") || undefined });
  if (!parsed.success) return { ok: false, pesan: parsed.error.issues.map((i) => i.message).join("\n") };
  const email = parsed.data.email.toLowerCase();
  const ip = await ipKlien();
  const kunciEmail = `login:email:${email}`;
  const kunciIp = `login:ip:${ip}`;
  if (await terlaluBanyak([{ kunci: kunciEmail, maks: 5 }, { kunci: kunciIp, maks: 30 }], 15)) {
    return { ok: false, pesan: "Terlalu banyak percobaan masuk yang gagal. Coba lagi dalam 15 menit." };
  }
  const user = await prisma.user.findUnique({ where: { email } });
  const cocok = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? HASH_DUMMY);
  if (!user || !cocok) {
    await catatPercobaan([kunciEmail, kunciIp]);
    return { ok: false, pesan: "Email atau password salah." };
  }
  await hapusPercobaan(kunciEmail);
  await masukkanSesi({ userId: user.id, peran: user.peran as Peran, nama: user.nama, penghasilId: user.penghasilId, pengelolaId: user.pengelolaId });
  try {
    await jalankanPemeriksaan(new Date(), true);
  } catch (e) {
    console.error("Pemeriksaan saat login gagal", e);
  }
  const tujuan = parsed.data.next && /^\/(?!\/)[\w\-/?=&%.]*$/.test(parsed.data.next) && !parsed.data.next.startsWith("/\\") ? parsed.data.next : BERANDA_PERAN[user.peran as Peran];
  redirect(tujuan);
}

export async function logoutAction() {
  const c = await cookies();
  c.delete(COOKIE_SESI);
  redirect("/login");
}
