import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { muridProfiles } from "@/db/schema";
import type { DataLokasiRumah } from "@/lib/validasi/lokasi";

export type LokasiRumah = {
  alamat: string;
  lokasi: { lat: number; lng: number } | null;
  diperbaruiPada: string;
};

function bentuk(baris: {
  alamat: string;
  latitude: number | null;
  longitude: number | null;
  diperbaruiPada: Date;
}): LokasiRumah {
  return {
    alamat: baris.alamat,
    lokasi:
      baris.latitude !== null && baris.longitude !== null
        ? { lat: baris.latitude, lng: baris.longitude }
        : null,
    diperbaruiPada: baris.diperbaruiPada.toISOString(),
  };
}

const kolom = {
  alamat: muridProfiles.alamat,
  latitude: muridProfiles.latitude,
  longitude: muridProfiles.longitude,
  diperbaruiPada: muridProfiles.diperbaruiPada,
};

// Data sensitif: hanya untuk murid pemiliknya (dan nanti admin/ustad terkait). Tidak di-cache.
export async function lokasiRumah(
  muridId: string,
): Promise<LokasiRumah | null> {
  const [baris] = await db
    .select(kolom)
    .from(muridProfiles)
    .where(eq(muridProfiles.id, muridId));
  return baris ? bentuk(baris) : null;
}

// Mengubah titik rumah tidak mengubah perhitungan_transport yang sudah tersimpan: biaya
// pendaftaran lama tetap memakai titik dan tarif saat dihitung.
export async function simpanLokasiRumah(
  muridId: string,
  data: DataLokasiRumah,
): Promise<LokasiRumah | null> {
  const [baris] = await db
    .update(muridProfiles)
    .set({
      alamat: data.alamat,
      latitude: data.lokasi?.lat ?? null,
      longitude: data.lokasi?.lng ?? null,
    })
    .where(eq(muridProfiles.id, muridId))
    .returning(kolom);
  return baris ? bentuk(baris) : null;
}
