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
  return new TextEncoder().encode(process.env.AUTH_SECRET ?? "silb3-dev-auth-secret");
}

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
