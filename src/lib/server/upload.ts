import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

export const DIR_UPLOAD = path.join(process.cwd(), "uploads");
const TIPE: Record<string, string> = { "application/pdf": "pdf", "image/jpeg": "jpg", "image/png": "png" };
export const MAKS_UPLOAD = 5 * 1024 * 1024;

/** Simpan file upload (PDF/JPG/PNG, maks 5 MB) ke ./uploads; kembalikan URL /api/files/{nama}. */
export async function simpanUpload(file: File | null, prefix: string): Promise<{ url: string; nama: string } | null> {
  if (!file || typeof file === "string" || file.size === 0) return null;
  const ext = TIPE[file.type];
  if (!ext) throw new Error("Format file harus PDF, JPG, atau PNG");
  if (file.size > MAKS_UPLOAD) throw new Error("Ukuran file maksimal 5 MB");
  await mkdir(DIR_UPLOAD, { recursive: true });
  const nama = `${prefix}-${Date.now()}-${randomBytes(4).toString("hex")}.${ext}`;
  await writeFile(path.join(DIR_UPLOAD, nama), Buffer.from(await file.arrayBuffer()));
  return { url: `/api/files/${nama}`, nama: file.name || nama };
}
