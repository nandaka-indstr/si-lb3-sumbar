import "server-only";
import { randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";

const TIPE: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };
/** Batas 2 MB: file disimpan di database (hosting serverless tidak punya disk permanen). */
export const MAKS_UPLOAD = 2 * 1024 * 1024;

/** Cek tanda tangan file (magic bytes) supaya tipe tidak bisa dipalsukan lewat nama/ekstensi. */
function cocokTandaTangan(buf: Buffer, ext: string) {
  if (ext === "pdf") return buf.subarray(0, 5).toString("latin1") === "%PDF-";
  if (ext === "png") return buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (ext === "jpg") return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  return false;
}

/** Simpan file upload (PDF/JPG/PNG, maks 2 MB) ke tabel Berkas; kembalikan URL /api/files/{kunci}. */
export async function simpanUpload(file: File | null, prefix: string): Promise<{ url: string; nama: string } | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = TIPE[file.type];
  if (!ext) throw new Error("Format file harus PDF, JPG, atau PNG");
  if (file.size > MAKS_UPLOAD) throw new Error("Ukuran file maksimal 2 MB");
  const buf = Buffer.from(await file.arrayBuffer());
  if (!cocokTandaTangan(buf, ext)) throw new Error("Isi file tidak sesuai dengan formatnya (harus PDF, JPG, atau PNG asli)");
  const aman = prefix.replace(/[^\w-]/g, "").slice(0, 40) || "file";
  const kunci = `${aman}-${Date.now()}-${randomBytes(6).toString("hex")}.${ext}`;
  await prisma.berkas.create({ data: { kunci, nama: (file.name || kunci).slice(0, 150), mime: file.type, ukuran: buf.length, data: buf } });
  return { url: `/api/files/${kunci}`, nama: file.name || kunci };
}
