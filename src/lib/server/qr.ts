import "server-only";
import { prisma } from "@/lib/db";
import { buatQrToken, verifikasiQrToken } from "@/lib/domain/qrToken";
import { ekstrakToken } from "@/lib/domain/qrUrl";

export function qrSecret() {
  const s = process.env.QR_SECRET;
  if (s && s.length >= 32) return s;
  if (process.env.NODE_ENV === "production") throw new Error("QR_SECRET wajib diisi (minimal 32 karakter) di environment production.");
  return s || "silb3-dev-qr";
}
export function tokenBaru() {
  return buatQrToken(qrSecret());
}

/** Validasi tanda tangan HMAC token lalu cari manifesnya. */
export async function manifesDariToken(raw: string) {
  const token = ekstrakToken(raw ?? "");
  if (!token) return { error: "Token kosong." } as const;
  if (!verifikasiQrToken(token, qrSecret())) return { error: "QR/token tidak valid atau telah dimodifikasi (tanda tangan HMAC tidak cocok)." } as const;
  const m = await prisma.manifes.findUnique({ where: { qrToken: token } });
  if (!m) return { error: "Token sah tetapi manifes tidak ditemukan." } as const;
  return { manifes: m, token } as const;
}
