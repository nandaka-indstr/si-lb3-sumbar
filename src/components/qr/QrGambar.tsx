import QRCode from "qrcode";

export function urlScan(token: string) {
  const base = process.env.APP_URL ?? "http://localhost:3000";
  return `${base}/scan/${token}`;
}

/** QR transaksi (server component). Isi QR: URL http://localhost:3000/scan/{token}. */
export async function QrGambar({ token, ukuran = 220, keterangan }: { token: string; ukuran?: number; keterangan?: string }) {
  const url = urlScan(token);
  const data = await QRCode.toDataURL(url, { margin: 1, width: ukuran, color: { dark: "#134e4a", light: "#ffffff" } });
  return (
    <figure className="flex flex-col items-center gap-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={data} width={ukuran} height={ukuran} alt="QR transaksi" className="rounded-lg border bg-white p-1" />
      <figcaption className="text-center text-xs text-muted-foreground">
        {keterangan ? <span className="block font-medium text-foreground">{keterangan}</span> : null}
        Token manual: <code className="rounded bg-muted px-1 font-mono text-[11px] break-all text-foreground select-all">{token}</code>
      </figcaption>
    </figure>
  );
}
