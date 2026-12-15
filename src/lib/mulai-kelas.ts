// Kapan ustad boleh menekan "Mulai Kelas" pada kelas online. Fungsi murni agar sama di
// browser (tombol) dan nanti di server (bila tautan diberikan lewat API).

// Ruang meeting boleh dibuka sedikit lebih awal untuk menyiapkan layar dan menerima murid.
export const MENIT_BUKA_SEBELUM = 15;

export type StatusMulaiKelas =
  | { kode: "tanpa_tautan" }
  | { kode: "belum"; bukaPada: number }
  | { kode: "siap"; url: string }
  | { kode: "selesai" };

// Hanya tautan http(s) yang boleh dibuka; selain itu (mis. "javascript:") dianggap kosong.
export function tautanAman(url: string | null | undefined): URL | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u : null;
  } catch {
    return null;
  }
}

export function statusMulaiKelas(
  kelas: {
    mulaiPada: string;
    durasiMenit: number;
    linkMeeting?: string | null;
  },
  sekarang: number,
): StatusMulaiKelas {
  const mulai = Date.parse(kelas.mulaiPada);
  const selesai = mulai + kelas.durasiMenit * 60_000;
  if (sekarang >= selesai) return { kode: "selesai" };
  const tautan = tautanAman(kelas.linkMeeting);
  if (!tautan) return { kode: "tanpa_tautan" };
  const bukaPada = mulai - MENIT_BUKA_SEBELUM * 60_000;
  if (sekarang < bukaPada) return { kode: "belum", bukaPada };
  return { kode: "siap", url: tautan.href };
}
