import { redirect } from "next/navigation";
import { ShieldX } from "lucide-react";
import { wajibSesi } from "@/lib/auth";
import { Alert, LinkButton, PageHeader } from "@/components/ui";

/** Tujuan URL di dalam QR. Mengarahkan ke halaman scan sesuai peran. */
export default async function ScanLanding({ params }: { params: Promise<{ token: string }> }) {
  const s = await wajibSesi();
  const { token } = await params;
  if (s.peran === "PENGELOLA") redirect(`/pengelola/scan?token=${encodeURIComponent(token)}`);
  if (s.peran === "DLH") redirect(`/dlh/scan?token=${encodeURIComponent(token)}`);
  return (
    <div className="mx-auto max-w-lg">
      <PageHeader judul="QR transaksi" />
      <Alert variant="error">
        <ShieldX />
        <div>
          QR ini hanya dapat dipindai oleh <b>petugas pengelola</b> (serah terima #1 saat penjemputan) atau <b>petugas DLH</b> (serah terima #2 saat penerimaan). Akun penghasil cukup menampilkan QR di halaman detail permintaan.
        </div>
      </Alert>
      <LinkButton href="/penghasil/permintaan" variant="outline" className="mt-4">
        Ke riwayat permintaan
      </LinkButton>
    </div>
  );
}
