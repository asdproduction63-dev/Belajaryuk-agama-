// Hitung jarak & biaya transport kelas privat offline. Dipakai browser (perkiraan) dan
// nanti server (angka resmi saat pendaftaran), supaya keduanya selalu sama.

export type Titik = { lat: number; lng: number };

export const TARIF_PER_KM_BAWAAN = 15000;
const JARI_JARI_BUMI_KM = 6371;

const radian = (derajat: number) => (derajat * Math.PI) / 180;

// Jarak garis lurus di permukaan bumi (rumus haversine), dalam km.
export function jarakHaversineKm(a: Titik, b: Titik): number {
  const dLat = radian(b.lat - a.lat);
  const dLng = radian(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(radian(a.lat)) * Math.cos(radian(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * JARI_JARI_BUMI_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

export type RincianTransport = {
  jarakKm: number;
  tarifPerKm: number;
  biaya: number;
};

export const TARIF_PER_KM_MAKS = 100000;

function titikValid(t: Titik) {
  return (
    Number.isFinite(t.lat) &&
    Number.isFinite(t.lng) &&
    Math.abs(t.lat) <= 90 &&
    Math.abs(t.lng) <= 180
  );
}

// Jarak dibulatkan ke 0,1 km lebih dulu, lalu biaya = jarak × tarif. Dengan begitu
// perkalian yang tampil di rincian (mis. 7,3 km × Rp15.000) selalu cocok dengan totalnya.
// Dihitung dengan bilangan bulat (jarak dalam 0,1 km) agar tidak ada selisih pecahan
// desimal; biaya dibulatkan ke rupiah terdekat. Masukan tidak valid dilempar sebagai
// RangeError, karena hasilnya bisa dikunci ke database dan tidak boleh berisi NaN.
// Tarif mengikuti batas di tabel pengaturan (0 sampai TARIF_PER_KM_MAKS, bilangan bulat).
export function hitungTransport(
  ustad: Titik,
  rumah: Titik,
  tarifPerKm = TARIF_PER_KM_BAWAAN,
): RincianTransport {
  if (!titikValid(ustad) || !titikValid(rumah)) {
    throw new RangeError("Koordinat ustad atau rumah tidak valid.");
  }
  if (
    !Number.isSafeInteger(tarifPerKm) ||
    tarifPerKm < 0 ||
    tarifPerKm > TARIF_PER_KM_MAKS
  ) {
    throw new RangeError(
      `Tarif per km harus bilangan bulat 0 sampai ${TARIF_PER_KM_MAKS}.`,
    );
  }
  const persepuluhKm = Math.round(jarakHaversineKm(ustad, rumah) * 10);
  return {
    jarakKm: persepuluhKm / 10,
    tarifPerKm,
    biaya: Math.round((persepuluhKm * tarifPerKm) / 10),
  };
}

export function formatKm(km: number) {
  return `${km.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} km`;
}
