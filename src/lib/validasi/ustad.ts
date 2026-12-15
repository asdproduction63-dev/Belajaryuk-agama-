import { z } from "zod";
import { skemaTitik } from "./lokasi";
import {
  skemaEmail,
  skemaNama,
  skemaQueryDataAdmin,
  skemaTelepon,
  skemaWilayah,
} from "./umum";

// Aturan data ustad yang diisi admin (tambah & ubah). Dipakai form di browser dan nanti API
// admin, supaya pesan galatnya sama.

export const CARA_MENGAJAR = ["online", "offline", "keduanya"] as const;

const skemaMengampu = z.object({
  mapelId: z.string().min(1, "Pilih mapel."),
  mode: z.enum(CARA_MENGAJAR, { error: "Pilih cara mengajar." }),
  tarifPerSesi: z
    .number({ error: "Isi tarif dengan angka, mis. 75000." })
    .int("Tarif tanpa koma atau sen.")
    .min(0, "Tarif tidak boleh minus.")
    .max(10_000_000, "Tarif terlalu besar. Periksa lagi jumlah nolnya."),
});

const skemaDasarUstad = z.object({
  nama: skemaNama,
  telepon: skemaTelepon,
  wilayah: skemaWilayah,
  bio: z.string().trim().max(500, "Bio paling banyak 500 huruf."),
  // Titik berangkat ustad (pusat wilayah, bukan alamat persis). Wajib bila mengajar di rumah.
  lokasi: skemaTitik.nullable(),
  mengampu: z
    .array(skemaMengampu)
    .min(1, "Tambahkan minimal satu mapel.")
    .max(20, "Paling banyak 20 mapel."),
});

type DataDasar = z.infer<typeof skemaDasarUstad>;

function periksaSilang(data: DataDasar, ctx: z.RefinementCtx) {
  const sudah = new Set<string>();
  data.mengampu.forEach((m, i) => {
    if (m.mapelId && sudah.has(m.mapelId)) {
      ctx.addIssue({
        code: "custom",
        path: ["mengampu", i, "mapelId"],
        message: "Mapel ini sudah dipilih di baris lain.",
      });
    }
    sudah.add(m.mapelId);
  });
  if (data.mengampu.some((m) => m.mode !== "online") && !data.lokasi) {
    ctx.addIssue({
      code: "custom",
      path: ["lokasi"],
      message:
        "Tandai titik berangkat ustad. Titik ini wajib untuk kelas di rumah murid.",
    });
  }
}

// Ubah data: akun (email) tidak diubah dari form ini.
export const skemaUbahUstad = skemaDasarUstad.superRefine(periksaSilang);

// Tambah ustad: sekaligus membuat akun masuk dengan email ini.
export const skemaTambahUstad = skemaDasarUstad
  .extend({
    email: skemaEmail,
  })
  .superRefine(periksaSilang);

export type DataUbahUstad = z.infer<typeof skemaUbahUstad>;
export type DataTambahUstad = z.infer<typeof skemaTambahUstad>;

// Query GET /api/admin/ustad.
export const skemaQueryUstadAdmin = skemaQueryDataAdmin;
