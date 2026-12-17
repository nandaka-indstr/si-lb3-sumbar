/** Ambil token dari URL QR (http://localhost:3000/scan/{token}) atau token mentah. Aman dipakai di client. */
export function ekstrakToken(input: string): string {
  const s = input.trim();
  const m = s.match(/\/scan\/([^/?#\s]+)/);
  return m ? decodeURIComponent(m[1]) : s;
}
