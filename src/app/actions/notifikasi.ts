"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { sesiAksi } from "@/lib/auth";

export async function tandaiDibaca(fd: FormData) {
  const s = await sesiAksi();
  const id = Number(fd.get("id"));
  await prisma.notifikasi.updateMany({ where: { id, userId: s.userId }, data: { dibaca: true } });
  revalidatePath("/", "layout");
}

export async function tandaiSemuaDibaca() {
  const s = await sesiAksi();
  await prisma.notifikasi.updateMany({ where: { userId: s.userId, dibaca: false }, data: { dibaca: true } });
  revalidatePath("/", "layout");
}
