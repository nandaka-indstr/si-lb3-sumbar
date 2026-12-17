import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** token = idAcak.tandaTanganHMAC (base64url) — tidak bisa dipalsukan tanpa secret. */
export function buatQrToken(secret: string, id = randomBytes(9).toString("base64url")): string {
  const sig = createHmac("sha256", secret).update(id).digest("base64url").slice(0, 22);
  return `${id}.${sig}`;
}

export function verifikasiQrToken(token: string, secret: string): boolean {
  const [id, sig] = token.trim().split(".");
  if (!id || !sig) return false;
  const expected = createHmac("sha256", secret).update(id).digest("base64url").slice(0, 22);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export { ekstrakToken } from "./qrUrl";
