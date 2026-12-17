import { describe, expect, it } from "vitest";
import { kategoriTercakup, kodeTidakTercakup, statusEfektif, tersertifikasi } from "./sertifikasi";

const now = new Date("2026-12-17T00:00:00Z");
const hari = (n: number) => new Date(now.getTime() + n * 86_400_000);
const sert = (status: string, berlaku: number, kat: string[]) => ({ status, berlakuSampai: hari(berlaku), kategoriLimbah: JSON.stringify(kat) });

describe("sertifikasi", () => {
  it("status efektif: kedaluwarsa otomatis, ditolak tetap ditolak", () => {
    expect(statusEfektif(sert("TERVERIFIKASI", 10, []), now)).toBe("TERVERIFIKASI");
    expect(statusEfektif(sert("TERVERIFIKASI", -1, []), now)).toBe("KEDALUWARSA");
    expect(statusEfektif(sert("MENUNGGU", -1, []), now)).toBe("KEDALUWARSA");
    expect(statusEfektif(sert("DITOLAK", -1, []), now)).toBe("DITOLAK");
    expect(statusEfektif(sert("MENUNGGU", 5, []), now)).toBe("MENUNGGU");
  });

  it("hanya sertifikasi terverifikasi & berlaku yang dihitung", () => {
    const daftar = [sert("TERVERIFIKASI", 30, ["OLI_BEKAS"]), sert("MENUNGGU", 30, ["MEDIS"]), sert("TERVERIFIKASI", -2, ["BATERAI"])];
    expect([...kategoriTercakup(daftar, now)]).toEqual(["OLI_BEKAS"]);
    expect(tersertifikasi(daftar, now)).toBe(true);
    expect(tersertifikasi([sert("MENUNGGU", 30, ["MEDIS"])], now)).toBe(false);
  });

  it("kode limbah di luar cakupan terdeteksi", () => {
    const daftar = [sert("TERVERIFIKASI", 30, ["OLI_BEKAS", "KEMASAN_TERKONTAMINASI"])];
    expect(kodeTidakTercakup(["B105d", "B110d"], daftar, now)).toEqual([]);
    expect(kodeTidakTercakup(["B105d", "A337-1", "A102d"], daftar, now)).toEqual(["A337-1", "A102d"]);
    expect(kodeTidakTercakup(["KODE-TAK-DIKENAL"], daftar, now)).toEqual(["KODE-TAK-DIKENAL"]);
  });
});
