import { CircleCheck } from "lucide-react";

/** Pesan sukses setelah redirect server action (?pesan=...). */
export function Flash({ pesan }: { pesan?: string | string[] }) {
  const p = Array.isArray(pesan) ? pesan[0] : pesan;
  if (!p) return null;
  return (
    <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm whitespace-pre-line text-emerald-900">
      <CircleCheck className="mt-0.5 size-4 shrink-0" />
      <span>{p}</span>
    </div>
  );
}

export function denganPesan(url: string, pesan: string) {
  return `${url}${url.includes("?") ? "&" : "?"}pesan=${encodeURIComponent(pesan)}`;
}
