"use client";

import { useId } from "react";
import { formatJadwal } from "@/lib/format";
import { labelPlatform } from "@/lib/mock/katalog";
import { MENIT_BUKA_SEBELUM, statusMulaiKelas } from "@/lib/mulai-kelas";

const tombol =
  "inline-flex min-h-11 items-center justify-center rounded-lg px-5 font-semibold";

// Tombol "Mulai Kelas" untuk kelas online: membuka ruang Zoom/Meet di tab baru, aktif
// mulai 15 menit sebelum jadwal sampai kelas berakhir.
export function TombolMulaiKelas({
  kelas,
  sekarang,
}: {
  kelas: {
    mulaiPada: string;
    durasiMenit: number;
    linkMeeting?: string | null;
    platform: "zoom" | "google_meet" | "ruang_kelas" | null;
    // Wajib untuk platform ruang_kelas: tombol mengarah ke halaman ruang kelas.
    id?: string;
  };
  sekarang: number;
}) {
  const idKet = useId();
  const ruang = kelas.platform === "ruang_kelas";
  const status = statusMulaiKelas(
    { ...kelas, ruangKelasId: ruang ? kelas.id : null },
    sekarang,
  );
  if (status.kode === "selesai") return null;

  const platform = kelas.platform ? labelPlatform[kelas.platform] : "meeting";

  if (status.kode === "siap") {
    return (
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1">
        <a
          href={status.url}
          {...(ruang ? {} : { target: "_blank", rel: "noopener noreferrer" })}
          aria-describedby={idKet}
          className={`${tombol} bg-primary text-primary-foreground hover:bg-primary/90`}
        >
          Mulai Kelas
        </a>
        <span id={idKet} className="text-sm text-muted-foreground">
          {ruang
            ? "Membuka ruang kelas Belajar Yuk."
            : `Membuka ${platform} di tab baru.`}
        </span>
      </div>
    );
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1">
      <button
        type="button"
        disabled
        aria-describedby={idKet}
        className={`${tombol} cursor-not-allowed border bg-muted text-muted-foreground`}
      >
        Mulai Kelas
      </button>
      <span id={idKet} className="text-sm text-muted-foreground">
        {status.kode === "belum"
          ? `Bisa dimulai ${MENIT_BUKA_SEBELUM} menit sebelum jadwal, ${formatJadwal(new Date(status.bukaPada).toISOString())}.`
          : "Tautan meeting belum diisi atau tidak valid. Hubungi admin."}
      </span>
    </div>
  );
}
