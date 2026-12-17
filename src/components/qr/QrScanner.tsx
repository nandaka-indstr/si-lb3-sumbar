"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, CameraOff, Keyboard } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { ekstrakToken } from "@/lib/domain/qrUrl";

type Scanner = { stop: () => Promise<void>; clear: () => void };

/** Pemindai QR via webcam (html5-qrcode) + input token manual sebagai cadangan. */
export function QrScanner({ targetPath }: { targetPath: string }) {
  const router = useRouter();
  const [aktif, setAktif] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manual, setManual] = useState("");
  const scannerRef = useRef<Scanner | null>(null);

  const pergi = (raw: string) => {
    const t = ekstrakToken(raw);
    if (!t) return;
    router.push(`${targetPath}?token=${encodeURIComponent(t)}`);
  };

  async function mulai() {
    setError(null);
    try {
      const { Html5Qrcode } = await import("html5-qrcode");
      const sc = new Html5Qrcode("qr-reader");
      scannerRef.current = sc as unknown as Scanner;
      setAktif(true);
      await sc.start(
        { facingMode: "environment" },
        { fps: 10, qrbox: { width: 230, height: 230 } },
        async (text) => {
          await berhenti();
          pergi(text);
        },
        () => {},
      );
    } catch (e) {
      setAktif(false);
      setError("Kamera tidak dapat diakses (" + (e instanceof Error ? e.message : String(e)) + "). Gunakan input token manual di bawah.");
    }
  }

  async function berhenti() {
    const sc = scannerRef.current;
    scannerRef.current = null;
    setAktif(false);
    if (sc) {
      try {
        await sc.stop();
        sc.clear();
      } catch {
        /* sudah berhenti */
      }
    }
  }

  useEffect(() => {
    return () => {
      const sc = scannerRef.current;
      if (sc) sc.stop().catch(() => {});
    };
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div className="overflow-hidden rounded-lg border bg-slate-900">
        <div id="qr-reader" className="mx-auto w-full max-w-md" />
        {!aktif ? (
          <div className="flex h-56 flex-col items-center justify-center gap-3 text-slate-300">
            <Camera className="size-10" />
            <Button onClick={mulai}>
              <Camera /> Aktifkan kamera
            </Button>
          </div>
        ) : null}
      </div>
      {aktif ? (
        <Button variant="outline" onClick={berhenti}>
          <CameraOff /> Hentikan kamera
        </Button>
      ) : null}
      {error ? <p className="rounded-md bg-amber-50 p-2 text-sm text-amber-900">{error}</p> : null}
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(e) => {
          e.preventDefault();
          pergi(manual);
        }}
      >
        <div className="relative flex-1">
          <Keyboard className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input value={manual} onChange={(e) => setManual(e.target.value)} placeholder="Tempel token atau URL QR…" className="pl-8 font-mono" aria-label="Token manual" />
        </div>
        <Button type="submit" variant="secondary">
          Proses token
        </Button>
      </form>
    </div>
  );
}
