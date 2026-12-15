import "server-only";

import { and, asc, eq, inArray, or } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/db";
import {
  mapel,
  users,
  ustadMapel,
  ustadProfiles,
  type ModeMengajar,
} from "@/db/schema";

// Kolom yang boleh keluar ke publik (tanpa kolom waktu internal).
const kolomMapel = {
  id: mapel.id,
  nama: mapel.nama,
  indukId: mapel.indukId,
  deskripsi: mapel.deskripsi,
  ikon: mapel.ikon,
};

export type MapelPublik = {
  id: string;
  nama: string;
  indukId: string | null;
  deskripsi: string;
  ikon: string;
};

export type PengampuMapel = {
  id: string;
  nama: string;
  foto: string | null;
  bio: string;
  wilayah: string;
  mengampu: { mapelId: string; mode: ModeMengajar; tarifPerSesi: number }[];
};

export type DetailMapelPublik = {
  mapel: MapelPublik;
  induk: MapelPublik | null;
  subMapel: MapelPublik[];
  saudara: MapelPublik[];
  pengampu: PengampuMapel[];
};

// Tag dipakai untuk membuang cache saat admin mengubah mapel/ustad (revalidateTag).
export const TAG_MAPEL = "mapel";
export const TAG_USTAD = "ustad";

export async function ambilDaftarMapel(): Promise<MapelPublik[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_MAPEL);
  return db
    .select(kolomMapel)
    .from(mapel)
    .orderBy(asc(mapel.urutan), asc(mapel.nama));
}

export async function ambilDetailMapel(
  id: string,
): Promise<DetailMapelPublik | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_MAPEL, TAG_USTAD);

  const [utama] = await db
    .select(kolomMapel)
    .from(mapel)
    .where(eq(mapel.id, id))
    .limit(1);
  if (!utama) return null;

  // Satu query untuk induk, anak, dan saudara (anak dari induk yang sama).
  const terkait = await db
    .select(kolomMapel)
    .from(mapel)
    .where(
      or(
        utama.indukId ? eq(mapel.id, utama.indukId) : undefined,
        eq(mapel.indukId, utama.id),
        utama.indukId ? eq(mapel.indukId, utama.indukId) : undefined,
      ),
    )
    .orderBy(asc(mapel.urutan), asc(mapel.nama));

  const induk = terkait.find((m) => m.id === utama.indukId) ?? null;
  const subMapel = terkait.filter((m) => m.indukId === utama.id);
  const saudara = utama.indukId
    ? terkait.filter((m) => m.indukId === utama.indukId && m.id !== utama.id)
    : [];

  // Pengampu mapel induk ikut mencakup pengampu sub-mapelnya.
  const idMapel = [utama.id, ...subMapel.map((m) => m.id)];
  const baris = await db
    .select({
      ustadId: ustadProfiles.id,
      nama: users.nama,
      foto: users.foto,
      bio: ustadProfiles.bio,
      wilayah: ustadProfiles.wilayah,
      mapelId: ustadMapel.mapelId,
      mode: ustadMapel.mode,
      tarifPerSesi: ustadMapel.tarifPerSesi,
    })
    .from(ustadMapel)
    .innerJoin(ustadProfiles, eq(ustadMapel.ustadId, ustadProfiles.id))
    .innerJoin(users, eq(ustadProfiles.userId, users.id))
    .where(
      and(
        inArray(ustadMapel.mapelId, idMapel),
        eq(ustadProfiles.statusAktif, true),
      ),
    )
    .orderBy(asc(users.nama));

  const perUstad = new Map<string, PengampuMapel>();
  for (const b of baris) {
    const ada = perUstad.get(b.ustadId) ?? {
      id: b.ustadId,
      nama: b.nama,
      foto: b.foto,
      bio: b.bio,
      wilayah: b.wilayah,
      mengampu: [],
    };
    ada.mengampu.push({
      mapelId: b.mapelId,
      mode: b.mode,
      tarifPerSesi: b.tarifPerSesi,
    });
    perUstad.set(b.ustadId, ada);
  }

  return {
    mapel: utama,
    induk,
    subMapel,
    saudara,
    pengampu: [...perUstad.values()],
  };
}
