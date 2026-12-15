import "server-only";

import { asc, eq } from "drizzle-orm";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import {
  mapel,
  users,
  ustadMapel,
  ustadProfiles,
  type ModeMengajar,
} from "@/db/schema";
import { ambilDaftarMapel, TAG_MAPEL, TAG_USTAD } from "@/lib/data/mapel";
import { cocokModeMengajar, normalisasi } from "@/lib/filter-katalog";

export type AmpuanPublik = {
  mapelId: string;
  mapelNama: string;
  mode: ModeMengajar;
  tarifPerSesi: number;
};

export type UstadPublik = {
  id: string;
  nama: string;
  foto: string | null;
  bio: string;
  wilayah: string;
  // Hanya ampuan yang cocok dengan filter mapel/cara belajar.
  mengampu: AmpuanPublik[];
  tarifTerendah: number | null;
};

export const skemaFilterUstad = z.object({
  mapel: z.string().trim().max(60).optional(),
  cara: z.enum(["semua", "online", "offline"]).default("semua"),
  cari: z.string().trim().max(100).optional(),
});
export type FilterUstad = z.infer<typeof skemaFilterUstad>;

// Semua ustad aktif beserta ampuannya. Datanya kecil (puluhan ustad), jadi diambil sekali,
// di-cache, lalu disaring di memori; kata cari tidak ikut jadi kunci cache.
async function semuaUstadAktif(): Promise<
  (UstadPublik & { teksCari: string })[]
> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAG_USTAD, TAG_MAPEL);

  const baris = await db
    .select({
      id: ustadProfiles.id,
      nama: users.nama,
      foto: users.foto,
      bio: ustadProfiles.bio,
      wilayah: ustadProfiles.wilayah,
      mapelId: ustadMapel.mapelId,
      mapelNama: mapel.nama,
      mode: ustadMapel.mode,
      tarifPerSesi: ustadMapel.tarifPerSesi,
    })
    .from(ustadProfiles)
    .innerJoin(users, eq(ustadProfiles.userId, users.id))
    .innerJoin(ustadMapel, eq(ustadMapel.ustadId, ustadProfiles.id))
    .innerJoin(mapel, eq(ustadMapel.mapelId, mapel.id))
    .where(eq(ustadProfiles.statusAktif, true))
    .orderBy(asc(users.nama), asc(mapel.urutan));

  const perUstad = new Map<string, UstadPublik & { teksCari: string }>();
  for (const b of baris) {
    const u = perUstad.get(b.id) ?? {
      id: b.id,
      nama: b.nama,
      foto: b.foto,
      bio: b.bio,
      wilayah: b.wilayah,
      mengampu: [],
      tarifTerendah: null,
      teksCari: "",
    };
    u.mengampu.push({
      mapelId: b.mapelId,
      mapelNama: b.mapelNama,
      mode: b.mode,
      tarifPerSesi: b.tarifPerSesi,
    });
    perUstad.set(b.id, u);
  }
  for (const u of perUstad.values()) {
    u.teksCari = normalisasi(
      [u.nama, u.bio, u.wilayah, ...u.mengampu.map((a) => a.mapelNama)].join(
        " ",
      ),
    );
  }
  return [...perUstad.values()];
}

export async function cariUstad(filter: FilterUstad): Promise<UstadPublik[]> {
  const [semua, daftarMapel] = await Promise.all([
    semuaUstadAktif(),
    ambilDaftarMapel(),
  ]);

  // Memilih mapel induk ikut mencakup sub-mapelnya (Bahasa Arab → Nahwu, Shorof).
  const idMapel = filter.mapel
    ? new Set([
        filter.mapel,
        ...daftarMapel
          .filter((m) => m.indukId === filter.mapel)
          .map((m) => m.id),
      ])
    : null;
  const kata = filter.cari ? normalisasi(filter.cari) : "";

  const hasil: UstadPublik[] = [];
  for (const { teksCari, ...u } of semua) {
    const mengampu = u.mengampu.filter(
      (a) =>
        (!idMapel || idMapel.has(a.mapelId)) &&
        cocokModeMengajar(a.mode, filter.cara),
    );
    if (mengampu.length === 0) continue;
    if (kata && !teksCari.includes(kata)) continue;
    hasil.push({
      ...u,
      mengampu,
      tarifTerendah: Math.min(...mengampu.map((a) => a.tarifPerSesi)),
    });
  }
  return hasil;
}
