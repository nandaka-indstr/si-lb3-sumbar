import "server-only";
import { prisma } from "@/lib/db";
import type { TipeNotifikasi } from "@/lib/domain/konstanta";

export type DataNotif = { tipe: TipeNotifikasi; judul: string; pesan: string; link?: string | null; kunciUnik?: string | null };

/** Membuat notifikasi; bila kunciUnik sudah ada untuk user tsb, dilewati (idempoten). */
export async function kirimNotif(userIds: number[], d: DataNotif): Promise<number> {
  let dibuat = 0;
  for (const userId of userIds) {
    if (d.kunciUnik) {
      const ada = await prisma.notifikasi.findUnique({ where: { userId_kunciUnik: { userId, kunciUnik: d.kunciUnik } }, select: { id: true } });
      if (ada) continue;
    }
    try {
      await prisma.notifikasi.create({ data: { userId, tipe: d.tipe, judul: d.judul, pesan: d.pesan, link: d.link ?? null, kunciUnik: d.kunciUnik ?? null } });
      dibuat++;
    } catch {
      // balapan unik — abaikan
    }
  }
  return dibuat;
}

export async function userPenghasil(id: number) {
  return (await prisma.user.findMany({ where: { penghasilId: id }, select: { id: true } })).map((u) => u.id);
}
export async function userPengelola(id: number) {
  return (await prisma.user.findMany({ where: { pengelolaId: id }, select: { id: true } })).map((u) => u.id);
}
export async function userDlh() {
  return (await prisma.user.findMany({ where: { peran: "DLH" }, select: { id: true } })).map((u) => u.id);
}

export async function notifPenghasil(id: number, d: DataNotif) {
  return kirimNotif(await userPenghasil(id), d);
}
export async function notifPengelola(id: number, d: DataNotif) {
  return kirimNotif(await userPengelola(id), d);
}
export async function notifDlh(d: DataNotif) {
  return kirimNotif(await userDlh(), d);
}
