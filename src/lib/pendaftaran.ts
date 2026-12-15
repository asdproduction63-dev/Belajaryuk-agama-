// Tipe, label, dan pemanggil API pendaftaran untuk komponen di browser. Datanya dibaca dan
// disimpan server (src/lib/data/pendaftaran.ts lewat /api/pendaftaran dan /api/pembayaran).

export type StatusPendaftaran =
  "menunggu" | "disetujui" | "ditolak" | "selesai";

export type JenisTagihan = "biaya_kelas" | "biaya_transport";
export type StatusBayar = "belum_bayar" | "menunggu_verifikasi" | "lunas";

// Satu baris tabel pembayaran, dibuat saat pendaftaran disetujui.
export type Tagihan = {
  id: string;
  jenis: JenisTagihan;
  jumlah: number;
  status: StatusBayar;
  tanggalBayar: string | null;
};

export const labelJenisTagihan: Record<JenisTagihan, string> = {
  biaya_kelas: "Biaya kelas",
  biaya_transport: "Biaya transport",
};

export const labelStatusBayar: Record<StatusBayar, string> = {
  belum_bayar: "Belum dibayar",
  menunggu_verifikasi: "Menunggu verifikasi",
  lunas: "Lunas",
};

export const labelStatusPendaftaran: Record<StatusPendaftaran, string> = {
  menunggu: "Menunggu persetujuan",
  disetujui: "Disetujui",
  ditolak: "Ditolak",
  selesai: "Selesai",
};

// Ringkasan pendaftaran yang sudah ada, untuk layar "sudah terdaftar" di halaman daftar.
export type PendaftaranTerkirim = {
  status: StatusPendaftaran;
  catatan: string;
  dibuatPada: string;
};

type GalatApi = { kode: string; pesan: string; rincian?: unknown };

async function bacaGalat(r: Response): Promise<GalatApi> {
  const isi = await r.json().catch(() => null);
  return {
    kode: isi?.error?.kode ?? `http_${r.status}`,
    pesan:
      isi?.error?.pesan ??
      "Permintaan belum berhasil. Periksa koneksi internet lalu coba lagi.",
    rincian: isi?.error?.rincian,
  };
}

const GALAT_JARINGAN: GalatApi = {
  kode: "jaringan",
  pesan: "Tidak tersambung ke server. Periksa koneksi internet lalu coba lagi.",
};

export type BiayaTerkini = {
  tarifKelas: number;
  transport: { jarakKm: number; tarifPerKm: number; biaya: number } | null;
};

export type HasilKirimPendaftaran =
  | { ok: true; data: PendaftaranTerkirim }
  | { ok: false; galat: GalatApi; biayaTerkini?: BiayaTerkini };

// POST /api/pendaftaran. biayaDisetujui = angka yang dilihat murid; server menolak bila
// berbeda dengan hitungannya sendiri (kode biaya_berubah, beserta biaya terkini).
export async function kirimPendaftaran(data: {
  kelasId: string;
  catatan: string;
  biayaDisetujui: { tarifKelas: number; transport: number | null };
}): Promise<HasilKirimPendaftaran> {
  try {
    const r = await fetch("/api/pendaftaran", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...data, setujuBiaya: true }),
    });
    if (r.ok) {
      const { data: d } = await r.json();
      return {
        ok: true,
        data: {
          status: d.status,
          catatan: d.catatan,
          dibuatPada: d.dibuatPada,
        },
      };
    }
    const galat = await bacaGalat(r);
    const biayaTerkini =
      galat.kode === "biaya_berubah"
        ? (galat.rincian as { biayaTerkini?: BiayaTerkini })?.biayaTerkini
        : undefined;
    return { ok: false, galat, biayaTerkini };
  } catch {
    return { ok: false, galat: GALAT_JARINGAN };
  }
}

export type PerkiraanTransport = {
  jarakKm: number;
  tarifPerKm: number;
  biaya: number;
};

// POST /api/transport/hitung dengan titik rumah yang tersimpan di profil murid.
export async function perkiraanTransport(
  ustadId: string,
  mapelId: string,
): Promise<
  { ok: true; data: PerkiraanTransport } | { ok: false; galat: GalatApi }
> {
  try {
    const r = await fetch("/api/transport/hitung", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ustadId, mapelId }),
    });
    if (r.ok) return { ok: true, data: (await r.json()).data };
    return { ok: false, galat: await bacaGalat(r) };
  } catch {
    return { ok: false, galat: GALAT_JARINGAN };
  }
}

// POST /api/pembayaran/:pembayaranId/bukti (multipart: berkas, catatan).
export async function kirimBuktiBayar(isi: {
  pembayaranId: string;
  berkas: File;
  catatan: string;
}): Promise<{ ok: true } | { ok: false; galat: GalatApi }> {
  const form = new FormData();
  form.append("berkas", isi.berkas);
  if (isi.catatan.trim()) form.append("catatan", isi.catatan.trim());
  try {
    const r = await fetch(
      `/api/pembayaran/${encodeURIComponent(isi.pembayaranId)}/bukti`,
      { method: "POST", body: form },
    );
    if (r.ok) return { ok: true };
    return { ok: false, galat: await bacaGalat(r) };
  } catch {
    return { ok: false, galat: GALAT_JARINGAN };
  }
}
