import "server-only";
import { cookies } from "next/headers";
import { buatTokenSesi, COOKIE_SESI, OPSI_COOKIE_SESI, type Sesi } from "@/lib/session";

/** Tulis cookie sesi. JANGAN dipindah ke file "use server" (akan jadi endpoint publik). */
export async function masukkanSesi(s: Sesi) {
  const token = await buatTokenSesi(s);
  const c = await cookies();
  c.set(COOKIE_SESI, token, OPSI_COOKIE_SESI);
}
