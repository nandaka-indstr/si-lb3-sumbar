import { redirect } from "next/navigation";
import { getSesi } from "@/lib/auth";
import { BERANDA_PERAN } from "@/lib/session";

export default async function Home() {
  const s = await getSesi();
  redirect(s ? BERANDA_PERAN[s.peran] : "/login");
}
