import { z } from "zod";

// Aturan bukti bayar (tabel pembayaran, kolom bukti_bayar). Dipakai modal unggah di Kelas Saya
// dan nanti endpoint unggah di server, supaya pesannya sama. Server tetap wajib memeriksa
// isi file (bukan hanya nama dan tipe yang dikirim browser).
export const MAKS_BUKTI_BYTE = 2 * 1024 * 1024;
export const MAKS_CATATAN_BUKTI = 200;

export const TIPE_BUKTI = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "application/pdf": [".pdf"],
} as const;

// Untuk atribut accept pada input file.
export const acceptBukti = [
  ...Object.keys(TIPE_BUKTI),
  ...Object.values(TIPE_BUKTI).flat(),
].join(",");

type BerkasRingkas = { name: string; size: number; type: string };

// null bila berkas boleh dikirim, atau pesan galat untuk ditampilkan di bawah isian.
export function periksaBuktiBayar(berkas: BerkasRingkas | null | undefined) {
  if (!berkas) return "Pilih foto atau PDF bukti transfer.";
  if (berkas.size === 0) return "Berkas kosong. Pilih berkas lain.";
  const nama = berkas.name.toLowerCase();
  const ekstensi = nama.slice(nama.lastIndexOf("."));
  const daftarEkstensi = TIPE_BUKTI[berkas.type as keyof typeof TIPE_BUKTI] as
    readonly string[] | undefined;
  if (!daftarEkstensi || !daftarEkstensi.includes(ekstensi)) {
    return "Format belum didukung. Gunakan JPG, PNG, WEBP, atau PDF.";
  }
  if (berkas.size > MAKS_BUKTI_BYTE) {
    return `Ukuran berkas ${formatUkuran(berkas.size)}, maksimal 2 MB. Kecilkan foto atau potong bagian yang perlu saja.`;
  }
  return null;
}

export const skemaCatatanBukti = z
  .string()
  .trim()
  .max(
    MAKS_CATATAN_BUKTI,
    `Catatan paling banyak ${MAKS_CATATAN_BUKTI} karakter.`,
  );

export function formatUkuran(byte: number) {
  if (byte < 1024) return `${byte} B`;
  if (byte < 1024 * 1024) return `${Math.round(byte / 1024)} KB`;
  return `${(byte / (1024 * 1024)).toLocaleString("id-ID", { maximumFractionDigits: 1 })} MB`;
}

// Pemeriksaan isi berkas di server: tipe yang dikirim browser bisa dipalsukan, jadi beberapa
// byte pertama harus cocok dengan tipenya.
export function isiCocokDenganTipe(isi: Uint8Array, tipe: string) {
  const awal = (...b: number[]) => b.every((x, i) => isi[i] === x);
  const teks = (dari: number, s: string) =>
    [...s].every((ch, i) => isi[dari + i] === ch.charCodeAt(0));
  switch (tipe) {
    case "image/jpeg":
      return awal(0xff, 0xd8, 0xff);
    case "image/png":
      return awal(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
    case "image/webp":
      return teks(0, "RIFF") && teks(8, "WEBP");
    case "application/pdf":
      return teks(0, "%PDF-");
    default:
      return false;
  }
}

// Body POST /api/admin/pembayaran/:id/verifikasi.
// terima: bukti yang sedang diperiksa → lunas. tolak: bukti ditolak dengan alasan → belum
// dibayar (murid mengunggah ulang). lunas_tunai: dibayar tanpa transfer → langsung lunas.
export const skemaVerifikasiPembayaran = z.discriminatedUnion(
  "aksi",
  [
    z.object({ aksi: z.literal("terima") }),
    z.object({
      aksi: z.literal("tolak"),
      alasan: z
        .string({ error: "Tulis alasan penolakan bukti." })
        .trim()
        .min(
          5,
          "Tulis alasan singkat, minimal 5 huruf, mis. nominal tidak terbaca.",
        )
        .max(300, "Alasan paling banyak 300 huruf."),
    }),
    z.object({ aksi: z.literal("lunas_tunai") }),
  ],
  { error: "Pilih aksi: terima, tolak, atau lunas_tunai." },
);

export type DataVerifikasiPembayaran = z.infer<
  typeof skemaVerifikasiPembayaran
>;

export const skemaQueryPembayaranAdmin = z.object({
  status: z
    .enum(["menunggu_verifikasi", "belum_bayar", "lunas", "semua"])
    .catch("menunggu_verifikasi"),
  cari: z.string().trim().min(1).max(100).optional().catch(undefined),
});
