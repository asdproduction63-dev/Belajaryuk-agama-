import "server-only";

import { randomInt } from "node:crypto";
import { revalidateTag } from "next/cache";
import { TAG_KELAS } from "@/lib/data/kelas";
import { TAG_MAPEL, TAG_USTAD } from "@/lib/data/mapel";

// Bantuan bersama endpoint admin data ustad dan murid.

// Pola ILIKE dari kata cari: % dan _ dicari apa adanya.
export const polaCari = (kata: string) =>
  `%${kata.replace(/[\\%_]/g, "\\$&")}%`;

// Nomor WhatsApp disimpan tanpa spasi/tanda minus; kosong disimpan null.
export const rapikanTelepon = (v: string) => v.replace(/[\s-]/g, "") || null;

export const galatUnik = (e: unknown) => {
  const g = e as { code?: string; cause?: { code?: string } };
  return g?.code === "23505" || g?.cause?.code === "23505";
};

// Password sementara untuk akun baru: 12 karakter tanpa huruf yang mudah tertukar (0/O, 1/l/I).
// Diberikan ke admin sekali, lalu pemilik akun wajib menggantinya saat pertama masuk.
export function buatPasswordSementara() {
  const huruf = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 12 }, () => huruf[randomInt(huruf.length)]).join(
    "",
  );
}

// Katalog, daftar kelas, dan detail mapel menampilkan nama/wilayah pengguna: buang cache-nya.
export function buangCacheKatalog() {
  revalidateTag(TAG_USTAD, { expire: 0 });
  revalidateTag(TAG_MAPEL, { expire: 0 });
  revalidateTag(TAG_KELAS, { expire: 0 });
}
