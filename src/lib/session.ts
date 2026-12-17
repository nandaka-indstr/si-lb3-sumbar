import { SignJWT, jwtVerify } from "jose";
import type { Peran } from "./domain/konstanta";

export const COOKIE_SESI = "silb3_sesi";

export type Sesi = {
  userId: number;
  peran: Peran;
  nama: string;
  penghasilId?: number | null;
  pengelolaId?: number | null;
};

function secret() {
  const s = process.env.AUTH_SECRET;
  if (!s || s.length < 32) {
    // Di production secret wajib & panjang; fallback hanya untuk pengembangan lokal.
    if (process.env.NODE_ENV === "production") throw new Error("AUTH_SECRET wajib diisi (minimal 32 karakter) di environment production.");
    return new TextEncoder().encode(s || "silb3-dev-auth-secret-hanya-untuk-lokal");
  }
  return new TextEncoder().encode(s);
}

/** Opsi cookie sesi: httpOnly, SameSite=Lax, Secure saat production (HTTPS). */
export const OPSI_COOKIE_SESI = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 12 * 3600,
};

export async function buatTokenSesi(s: Sesi): Promise<string> {
  return new SignJWT({ ...s })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(secret());
}

export async function bacaTokenSesi(token: string | undefined): Promise<Sesi | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as unknown as Sesi;
  } catch {
    return null;
  }
}

export const BERANDA_PERAN: Record<Peran, string> = {
  PENGHASIL: "/penghasil",
  PENGELOLA: "/pengelola",
  DLH: "/dlh",
};
