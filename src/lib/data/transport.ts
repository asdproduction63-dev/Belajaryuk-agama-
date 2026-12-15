import "server-only";

import { and, eq, inArray } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import {
  KUNCI_TARIF_PER_KM,
  pengaturan,
  ustadMapel,
  ustadProfiles,
} from "@/db/schema";
import {
  hitungTransport,
  TARIF_PER_KM_BAWAAN,
  type Titik,
} from "@/lib/transport";

export const TAG_PENGATURAN = "pengaturan";

// Tarif per km dari tabel pengaturan (diubah admin tanpa deploy). Setelah admin menyimpan
// tarif baru, panggil revalidateTag(TAG_PENGATURAN, { expire: 0 }).
export async function tarifPerKmBerlaku(): Promise<number> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_PENGATURAN);

  const [baris] = await db
    .select({ nilai: pengaturan.nilai })
    .from(pengaturan)
    .where(eq(pengaturan.kunci, KUNCI_TARIF_PER_KM));
  const tarif = Number(baris?.nilai);
  if (!baris || !Number.isSafeInteger(tarif) || tarif < 0) {
    console.warn(
      `[transport] pengaturan ${KUNCI_TARIF_PER_KM} kosong/tidak valid; memakai ${TARIF_PER_KM_BAWAAN}.`,
    );
    return TARIF_PER_KM_BAWAAN;
  }
  return tarif;
}

export type HasilHitungTransport =
  | {
      ok: true;
      data: {
        ustadId: string;
        jarakKm: number;
        tarifPerKm: number;
        biaya: number;
        // Titik asal & tujuan yang dipakai; disimpan ke perhitungan_transport. Jangan
        // kirim titik asal (rumah ustad) apa adanya ke publik.
        asal: Titik;
        tujuan: Titik;
      };
    }
  | {
      ok: false;
      kode:
        | "ustad_tidak_ditemukan"
        | "ustad_tidak_ke_rumah"
        | "lokasi_ustad_kosong";
    };

// Pembaca DB yang bisa diganti transaksi, agar dipakai juga di dalam transaksi pendaftaran.
type Pembaca = Pick<typeof db, "select">;

// Jarak garis lurus (haversine) dari lokasi ustad ke rumah murid × tarif yang berlaku.
// Rumus yang sama dipakai peta di browser, jadi perkiraan dan angka resmi selalu cocok.
// mapelId (opsional): pastikan ustad mengajar mapel itu di rumah, bukan sekadar mapel apa pun.
export async function hitungTransportKeUstad(
  ustadId: string,
  rumah: Titik,
  opsi: { mapelId?: string; pembaca?: Pembaca; tarifPerKm?: number } = {},
): Promise<HasilHitungTransport> {
  const pembaca = opsi.pembaca ?? db;
  const [ustad] = await pembaca
    .select({
      id: ustadProfiles.id,
      latitude: ustadProfiles.latitude,
      longitude: ustadProfiles.longitude,
    })
    .from(ustadProfiles)
    .where(
      and(eq(ustadProfiles.id, ustadId), eq(ustadProfiles.statusAktif, true)),
    );
  if (!ustad) return { ok: false, kode: "ustad_tidak_ditemukan" };

  const [keRumah] = await pembaca
    .select({ id: ustadMapel.id })
    .from(ustadMapel)
    .where(
      and(
        eq(ustadMapel.ustadId, ustadId),
        inArray(ustadMapel.mode, ["offline", "keduanya"]),
        opsi.mapelId ? eq(ustadMapel.mapelId, opsi.mapelId) : undefined,
      ),
    )
    .limit(1);
  if (!keRumah) return { ok: false, kode: "ustad_tidak_ke_rumah" };

  if (ustad.latitude === null || ustad.longitude === null) {
    return { ok: false, kode: "lokasi_ustad_kosong" };
  }

  const asal = { lat: ustad.latitude, lng: ustad.longitude };
  const tarif = opsi.tarifPerKm ?? (await tarifPerKmBerlaku());
  const rincian = hitungTransport(asal, rumah, tarif);
  return { ok: true, data: { ustadId, ...rincian, asal, tujuan: rumah } };
}
