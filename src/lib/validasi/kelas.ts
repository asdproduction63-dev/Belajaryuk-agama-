import { z } from "zod";
import type { Platform } from "@/db/schema";

// Sama dengan PLATFORM di schema; ditulis ulang agar file ini tidak menarik drizzle ke browser.
const PLATFORM = [
  "zoom",
  "google_meet",
  "ruang_kelas",
] as const satisfies readonly Platform[];
type PlatformLuar = Exclude<Platform, "ruang_kelas">;

// Pola yang sama dengan check kelas_link_meeting_valid di database. Dipakai form kelas
// (admin/ustad) agar kesalahan tampil di form, bukan sebagai galat database.
const POLA_TAUTAN: Record<PlatformLuar, RegExp> = {
  zoom: /^https:\/\/([a-z0-9-]+\.)*zoom\.us\/\S+$/,
  google_meet: /^https:\/\/meet\.google\.com\/\S+$/,
};

const CONTOH_TAUTAN: Record<PlatformLuar, string> = {
  zoom: "https://us02web.zoom.us/j/…",
  google_meet: "https://meet.google.com/…",
};

function periksaTautan(
  platform: Platform,
  link: string | null,
  ctx: z.RefinementCtx,
) {
  // Ruang Belajar Yuk tidak memakai tautan; isiannya dikosongkan oleh transform skema kelas.
  if (platform === "ruang_kelas") return;
  if (link && !POLA_TAUTAN[platform].test(link)) {
    ctx.addIssue({
      code: "custom",
      path: ["linkMeeting"],
      message: `Tautan harus berupa tautan ${platform === "zoom" ? "Zoom" : "Google Meet"} yang diawali https, mis. ${CONTOH_TAUTAN[platform]}`,
    });
  }
}

export const skemaTautanMeeting = z
  .object({
    platform: z.enum(["zoom", "google_meet"]),
    linkMeeting: z
      .string()
      .trim()
      .max(500, "Tautan maksimal 500 karakter.")
      .transform((v) => v || null)
      .nullable(),
  })
  .superRefine((d, ctx) => periksaTautan(d.platform, d.linkMeeting, ctx));

export type DataTautanMeeting = z.infer<typeof skemaTautanMeeting>;

// Tanggal "2027-01-08" + jam "19:30" (WIB) -> ISO dengan zona +07:00.
export const keIsoWib = (tanggal: string, jam: string) =>
  `${tanggal}T${jam}:00+07:00`;

// Kebalikan keIsoWib, untuk mengisi form ubah.
export function dariIsoWib(iso: string) {
  const bagian = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const ambil = (t: string) => bagian.find((p) => p.type === t)?.value ?? "";
  return {
    tanggal: `${ambil("year")}-${ambil("month")}-${ambil("day")}`,
    jam: `${ambil("hour")}:${ambil("minute")}`,
  };
}

export const MAKS_KAPASITAS_GRUP = 100;

// Form buat/ubah kelas online (grup atau privat online) di Panel Admin.
// minKapasitas = kursi yang sudah terisi (mode ubah): kapasitas tidak boleh di bawahnya.
// sekarangMs diisi saat jadwal wajib di masa depan (kelas baru, atau jadwal diubah).
export function skemaKelasOnline(opsi: {
  minKapasitas: number;
  sekarangMs?: number;
}) {
  return (
    z
      .object({
        judul: z
          .string()
          .trim()
          .min(5, "Tulis judul kelas, minimal 5 huruf.")
          .max(100, "Judul paling banyak 100 huruf."),
        mapelId: z.string().min(1, "Pilih mapel."),
        ustadId: z.string().min(1, "Pilih ustad pengampu."),
        mode: z.enum(["online_grup", "privat_online"], {
          error: "Pilih jenis kelas.",
        }),
        platform: z.enum(PLATFORM, { error: "Pilih platform." }),
        linkMeeting: z
          .string()
          .trim()
          .max(500, "Tautan maksimal 500 karakter.")
          .transform((v) => v || null),
        tanggal: z
          .string()
          .regex(/^\d{4}-\d{2}-\d{2}$/, "Pilih tanggal kelas."),
        jam: z.string().regex(/^\d{2}:\d{2}$/, "Pilih jam mulai."),
        durasiMenit: z
          .number({ error: "Isi durasi dalam menit, mis. 60." })
          .int("Durasi dalam menit bulat.")
          .min(30, "Durasi minimal 30 menit.")
          .max(240, "Durasi paling lama 240 menit (4 jam)."),
        kapasitas: z
          .number({ error: "Isi jumlah kursi dengan angka." })
          .int("Jumlah kursi bulat."),
      })
      .superRefine((d, ctx) => {
        periksaTautan(d.platform, d.linkMeeting, ctx);
        const maks = d.mode === "privat_online" ? 1 : MAKS_KAPASITAS_GRUP;
        const min = Math.max(
          d.mode === "privat_online" ? 1 : 2,
          opsi.minKapasitas,
        );
        if (d.kapasitas < min || d.kapasitas > maks) {
          ctx.addIssue({
            code: "custom",
            path: ["kapasitas"],
            message:
              d.mode === "privat_online"
                ? "Kelas privat hanya untuk 1 murid."
                : opsi.minKapasitas > d.kapasitas
                  ? `Sudah ${opsi.minKapasitas} kursi terisi, kapasitas tidak bisa di bawah itu.`
                  : `Kelas grup untuk 2 sampai ${MAKS_KAPASITAS_GRUP} murid.`,
          });
        }
        if (
          opsi.sekarangMs !== undefined &&
          /^\d{4}-\d{2}-\d{2}$/.test(d.tanggal) &&
          /^\d{2}:\d{2}$/.test(d.jam)
        ) {
          const mulai = Date.parse(keIsoWib(d.tanggal, d.jam));
          if (Number.isNaN(mulai)) {
            ctx.addIssue({
              code: "custom",
              path: ["tanggal"],
              message: "Tanggal tidak valid.",
            });
          } else if (mulai <= opsi.sekarangMs) {
            ctx.addIssue({
              code: "custom",
              path: ["tanggal"],
              message:
                "Jadwal sudah lewat. Pilih tanggal dan jam yang akan datang.",
            });
          }
        }
      })
      // Ruang Belajar Yuk tidak memakai tautan (check kelas_link_meeting_valid menolaknya).
      .transform((d) =>
        d.platform === "ruang_kelas" ? { ...d, linkMeeting: null } : d,
      )
  );
}

export type DataKelasOnline = z.input<ReturnType<typeof skemaKelasOnline>>;
export type HasilKelasOnline = z.output<ReturnType<typeof skemaKelasOnline>>;

// Kelas privat di rumah murid (belum ada form-nya): tanpa platform/tautan, selalu 1 murid.
export function skemaKelasRumah(opsi: { sekarangMs?: number }) {
  return z
    .object({
      judul: z
        .string()
        .trim()
        .min(5, "Tulis judul kelas, minimal 5 huruf.")
        .max(100, "Judul paling banyak 100 huruf."),
      mapelId: z.string().min(1, "Pilih mapel."),
      ustadId: z.string().min(1, "Pilih ustad pengampu."),
      mode: z.literal("privat_offline"),
      tanggal: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pilih tanggal kelas."),
      jam: z.string().regex(/^\d{2}:\d{2}$/, "Pilih jam mulai."),
      durasiMenit: z
        .number({ error: "Isi durasi dalam menit, mis. 60." })
        .int("Durasi dalam menit bulat.")
        .min(30, "Durasi minimal 30 menit.")
        .max(240, "Durasi paling lama 240 menit (4 jam)."),
    })
    .superRefine((d, ctx) => {
      if (opsi.sekarangMs === undefined) return;
      const mulai = Date.parse(keIsoWib(d.tanggal, d.jam));
      if (Number.isNaN(mulai)) {
        ctx.addIssue({
          code: "custom",
          path: ["tanggal"],
          message: "Tanggal tidak valid.",
        });
      } else if (mulai <= opsi.sekarangMs) {
        ctx.addIssue({
          code: "custom",
          path: ["tanggal"],
          message:
            "Jadwal sudah lewat. Pilih tanggal dan jam yang akan datang.",
        });
      }
    });
}

export type HasilKelasRumah = z.output<ReturnType<typeof skemaKelasRumah>>;
export type HasilKelasAdmin = HasilKelasOnline | HasilKelasRumah;

// Body POST/PATCH /api/admin/kelas: skema dipilih dari mode.
export function skemaKelasAdmin(
  mode: unknown,
  opsi: { minKapasitas: number; sekarangMs?: number },
) {
  return mode === "privat_offline"
    ? skemaKelasRumah(opsi)
    : skemaKelasOnline(opsi);
}

// Query GET /api/admin/kelas.
export const skemaQueryKelasAdmin = z.object({
  status: z.enum(["semua", "dibuka", "penuh", "selesai"]).default("semua"),
  mapel: z.string().trim().max(60).optional(),
  ustad: z.string().trim().max(100).optional(),
  cari: z.string().trim().max(100).optional(),
});

// Body PATCH /api/admin/kelas/:id/status: tandai selesai, atau buka lagi kelas yang belum lewat.
export const skemaStatusKelas = z.object({
  selesai: z.boolean(),
});
