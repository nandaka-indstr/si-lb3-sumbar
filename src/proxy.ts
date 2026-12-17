import { NextResponse, type NextRequest } from "next/server";
import { bacaTokenSesi, BERANDA_PERAN, COOKIE_SESI } from "./lib/session";

const AREA_PERAN: Record<string, string> = {
  "/penghasil": "PENGHASIL",
  "/pengelola": "PENGELOLA",
  "/dlh": "DLH",
};

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const sesi = await bacaTokenSesi(req.cookies.get(COOKIE_SESI)?.value);

  if (pathname === "/login") {
    if (sesi) return NextResponse.redirect(new URL(BERANDA_PERAN[sesi.peran], req.url));
    return NextResponse.next();
  }

  if (!sesi) {
    if (pathname.startsWith("/api/")) return NextResponse.json({ error: "Belum masuk" }, { status: 401 });
    const url = new URL("/login", req.url);
    if (pathname !== "/") url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (pathname === "/") return NextResponse.redirect(new URL(BERANDA_PERAN[sesi.peran], req.url));

  for (const [prefix, peran] of Object.entries(AREA_PERAN)) {
    if ((pathname === prefix || pathname.startsWith(prefix + "/")) && sesi.peran !== peran) {
      return NextResponse.redirect(new URL(BERANDA_PERAN[sesi.peran], req.url));
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|jpg|ico)$).*)"],
};
