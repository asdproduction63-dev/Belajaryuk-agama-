// Akses data katalog. Sekarang membaca data tiruan; di fase backend isi fungsi-fungsi
// ini diganti query Drizzle ke Neon tanpa mengubah halaman yang memakainya.
import {
  daftarKelas,
  daftarMapel,
  daftarUstad,
  type KelasRingkas,
  type Mapel,
  type Ustad,
  type UstadMapel,
} from "@/lib/mock/katalog";

export async function semuaMapel(): Promise<Mapel[]> {
  return daftarMapel;
}

export async function semuaUstad(): Promise<Ustad[]> {
  return daftarUstad;
}

// Semua kelas, termasuk yang sudah selesai (untuk riwayat murid).
export async function semuaKelas(): Promise<KelasRingkas[]> {
  return daftarKelas;
}

function kelasDibuka() {
  return daftarKelas.filter((k) => !k.selesai);
}

// Kelas yang masih bisa didaftari, urut dari jadwal terdekat.
// Di backend: status "dibuka"/"penuh" dan mulai_pada >= sekarang.
export async function kelasTersedia(): Promise<KelasRingkas[]> {
  return urutkanJadwal(kelasDibuka());
}

export type DetailKelas = {
  kelas: KelasRingkas;
  mapel: Mapel;
  ustad: Ustad;
  // Tarif ustad untuk mapel kelas ini (tabel ustad_mapel).
  tarifPerSesi: number | null;
};

export async function detailKelas(id: string): Promise<DetailKelas | null> {
  const kelas = daftarKelas.find((k) => k.id === id);
  if (!kelas) return null;
  const mapel = daftarMapel.find((m) => m.id === kelas.mapelId);
  const ustad = daftarUstad.find((u) => u.id === kelas.ustadId);
  if (!mapel || !ustad) return null;
  return {
    kelas,
    mapel,
    ustad,
    tarifPerSesi:
      ustad.mengampu.find((a) => a.mapelId === kelas.mapelId)?.tarifPerSesi ??
      null,
  };
}

// Kelas lain dengan mapel yang sama (termasuk kelas itu sendiri), untuk pilihan "ganti kelas".
export async function pilihanKelasSerupa(
  kelasId: string,
): Promise<DetailKelas[]> {
  const asal = daftarKelas.find((k) => k.id === kelasId);
  if (!asal || asal.selesai) return [];
  const hasil = await Promise.all(
    urutkanJadwal(kelasDibuka().filter((k) => k.mapelId === asal.mapelId)).map(
      (k) => detailKelas(k.id),
    ),
  );
  return hasil.filter((d): d is DetailKelas => d !== null);
}

export type DetailMapel = {
  mapel: Mapel;
  induk: Mapel | null;
  subMapel: Mapel[];
  // Sub-mapel lain di bawah induk yang sama (mis. Shorof saat membuka Nahwu).
  saudara: Mapel[];
  pengampu: { ustad: Ustad; ampuan: UstadMapel[] }[];
  kelas: KelasRingkas[];
};

export async function detailMapel(id: string): Promise<DetailMapel | null> {
  const mapel = daftarMapel.find((m) => m.id === id);
  if (!mapel) return null;

  const subMapel = daftarMapel.filter((m) => m.indukId === id);
  const ids = new Set([id, ...subMapel.map((s) => s.id)]);

  const pengampu = daftarUstad
    .map((ustad) => ({
      ustad,
      ampuan: ustad.mengampu.filter((a) => ids.has(a.mapelId)),
    }))
    .filter((p) => p.ampuan.length > 0);

  return {
    mapel,
    induk: daftarMapel.find((m) => m.id === mapel.indukId) ?? null,
    subMapel,
    saudara: mapel.indukId
      ? daftarMapel.filter((m) => m.indukId === mapel.indukId && m.id !== id)
      : [],
    pengampu,
    kelas: urutkanJadwal(kelasDibuka().filter((k) => ids.has(k.mapelId))),
  };
}

export type DetailUstad = {
  ustad: Ustad;
  ampuan: { mapel: Mapel; mode: UstadMapel["mode"]; tarifPerSesi: number }[];
  kelas: KelasRingkas[];
};

export async function detailUstad(id: string): Promise<DetailUstad | null> {
  const ustad = daftarUstad.find((u) => u.id === id);
  if (!ustad) return null;

  return {
    ustad,
    ampuan: ustad.mengampu.flatMap((a) => {
      const mapel = daftarMapel.find((m) => m.id === a.mapelId);
      return mapel
        ? [{ mapel, mode: a.mode, tarifPerSesi: a.tarifPerSesi }]
        : [];
    }),
    kelas: urutkanJadwal(kelasDibuka().filter((k) => k.ustadId === id)),
  };
}

function urutkanJadwal(kelas: KelasRingkas[]) {
  return [...kelas].sort((a, b) => a.mulaiPada.localeCompare(b.mulaiPada));
}
