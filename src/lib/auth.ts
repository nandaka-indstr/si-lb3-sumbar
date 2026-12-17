import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { prisma } from "./db";
import { LABEL_TIPE_PENGHASIL, type Peran } from "./domain/konstanta";
import { bacaTokenSesi, COOKIE_SESI, type Sesi } from "./session";

export const getSesi = cache(async (): Promise<Sesi | null> => {
  const c = await cookies();
  return bacaTokenSesi(c.get(COOKIE_SESI)?.value);
});

export async function wajibSesi(peran?: Peran): Promise<Sesi> {
  const s = await getSesi();
  if (!s) redirect("/login");
  if (peran && s.peran !== peran) redirect("/");
  return s;
}

export async function wajibPenghasil() {
  const s = await wajibSesi("PENGHASIL");
  return { sesi: s, penghasilId: s.penghasilId! };
}
export async function wajibPengelola() {
  const s = await wajibSesi("PENGELOLA");
  return { sesi: s, pengelolaId: s.pengelolaId! };
}
export async function wajibDlh() {
  return wajibSesi("DLH");
}

/** Untuk server action: kembalikan sesi atau lempar error ramah. */
export async function sesiAksi(peran?: Peran | Peran[]): Promise<Sesi> {
  const s = await getSesi();
  if (!s) throw new Error("Sesi berakhir, silakan masuk kembali.");
  const daftar = peran ? (Array.isArray(peran) ? peran : [peran]) : null;
  if (daftar && !daftar.includes(s.peran)) throw new Error("Anda tidak memiliki akses untuk aksi ini.");
  return s;
}

export const getProfilHeader = cache(async (s: Sesi) => {
  if (s.peran === "PENGHASIL" && s.penghasilId) {
    const p = await prisma.penghasil.findUnique({ where: { id: s.penghasilId }, select: { nama: true, tipe: true } });
    return { organisasi: p?.nama ?? "-", sub: `Penghasil · ${LABEL_TIPE_PENGHASIL[p?.tipe ?? ""] ?? "-"}` };
  }
  if (s.peran === "PENGELOLA" && s.pengelolaId) {
    const p = await prisma.pengelola.findUnique({ where: { id: s.pengelolaId }, select: { nama: true } });
    return { organisasi: p?.nama ?? "-", sub: "Pengelola Limbah B3" };
  }
  return { organisasi: "Dinas Lingkungan Hidup Provinsi Sumatera Barat", sub: "DLH · Pengawas & Penampung" };
});
