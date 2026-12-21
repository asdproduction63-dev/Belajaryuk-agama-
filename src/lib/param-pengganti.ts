// Dengan Cache Components, generateStaticParams wajib mengembalikan minimal satu param,
// termasuk saat database belum berisi ustad/mapel. Bila daftar kosong, pakai id pengganti
// ini; halamannya selalu menampilkan "tidak ditemukan".
export const ID_PENGGANTI = "__kosong__";

export function paramAtauPengganti<K extends string>(
  kunci: K,
  ids: string[],
): Record<K, string>[] {
  const daftar = ids.length > 0 ? ids : [ID_PENGGANTI];
  return daftar.map((id) => ({ [kunci]: id }) as Record<K, string>);
}
