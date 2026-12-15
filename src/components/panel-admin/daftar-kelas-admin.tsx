"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { formatRentangJadwal } from "@/lib/format";
import { labelModeKelas, labelPlatform } from "@/lib/tipe-katalog";
import type { KelasAdminDb, StatusKelasAdmin } from "@/lib/data/admin-kelas";
import { cn } from "@/lib/utils";
import { cocokTeks, KotakCari } from "./kotak-cari";

const pilihanStatus: { nilai: StatusKelasAdmin | "semua"; label: string }[] = [
  { nilai: "semua", label: "Semua" },
  { nilai: "dibuka", label: "Dibuka" },
  { nilai: "penuh", label: "Penuh" },
  { nilai: "selesai", label: "Selesai" },
];

// Warna status: dibuka = hijau utama, penuh = aksen, selesai = abu. Teks selalu ikut,
// jadi warna bukan satu-satunya penanda.
const gayaStatus: Record<StatusKelasAdmin, string> = {
  dibuka: "border-primary/40 bg-secondary text-primary",
  penuh: "border-accent bg-accent/30 text-foreground",
  selesai: "border-border bg-muted text-muted-foreground",
};

const labelStatus: Record<StatusKelasAdmin, string> = {
  dibuka: "Dibuka",
  penuh: "Penuh",
  selesai: "Selesai",
};

export function DaftarKelasAdmin({ data }: { data: KelasAdminDb[] }) {
  const [cari, setCari] = useState("");
  const [status, setStatus] = useState<StatusKelasAdmin | "semua">("semua");
  const [hanyaMasalah, setHanyaMasalah] = useState(false);
  const idMasalah = useId();

  // Angka di tombol status mengikuti filter lain (cari dan "perlu ditindak").
  const cocokCari = data.filter(
    (d) =>
      cocokTeks(cari, d.judul, d.mapel.nama, d.ustad.nama) &&
      (!hanyaMasalah || d.tanpaTautan || d.menunggu > 0),
  );
  const jumlah = (s: StatusKelasAdmin | "semua") =>
    s === "semua"
      ? cocokCari.length
      : cocokCari.filter((d) => d.status === s).length;
  const tampil = cocokCari.filter(
    (d) => status === "semua" || d.status === status,
  );
  const adaFilter = cari.trim() !== "" || status !== "semua" || hanyaMasalah;

  return (
    <div className="mt-8">
      <div className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <KotakCari
          label="Cari judul kelas, mapel, atau ustad"
          contoh="Contoh: Tajwid"
          nilai={cari}
          onUbah={setCari}
        />
        <fieldset>
          <legend className="font-medium">Status</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {pilihanStatus.map((p) => (
              <button
                key={p.nilai}
                type="button"
                aria-pressed={status === p.nilai}
                onClick={() => setStatus(p.nilai)}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-lg border px-3 font-medium",
                  status === p.nilai
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:border-primary hover:text-primary",
                )}
              >
                {p.label} ({jumlah(p.nilai)})
              </button>
            ))}
          </div>
        </fieldset>
        <div className="flex min-h-11 items-center gap-3">
          <input
            id={idMasalah}
            type="checkbox"
            checked={hanyaMasalah}
            onChange={(e) => setHanyaMasalah(e.target.checked)}
            className="size-5 accent-primary"
          />
          <label htmlFor={idMasalah}>
            Hanya yang perlu ditindak (tanpa tautan atau ada pendaftar menunggu)
          </label>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <p className="text-muted-foreground" aria-live="polite">
          {tampil.length} dari {data.length} kelas
        </p>
        {adaFilter && (
          <button
            type="button"
            onClick={() => {
              setCari("");
              setStatus("semua");
              setHanyaMasalah(false);
            }}
            className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
          >
            Hapus semua filter
          </button>
        )}
      </div>

      {tampil.length === 0 ? (
        <div className="mt-3 rounded-xl border border-dashed p-5 text-muted-foreground">
          {data.length === 0 ? (
            <>
              <p>
                Belum ada kelas. Buat kelas online atau kelas datang ke rumah;
                kelas langsung tampil di jadwal dan bisa didaftari murid.
              </p>
              <Link
                href="/panel-admin/kelas/baru"
                className="mt-3 inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90"
              >
                Buat kelas pertama
              </Link>
            </>
          ) : (
            <p>
              Tidak ada kelas yang cocok dengan filter ini. Ubah kata kunci atau
              hapus filter.
            </p>
          )}
        </div>
      ) : (
        <ul className="mt-3 divide-y rounded-xl border bg-card">
          {tampil.map((d) => (
            <BarisKelas key={d.id} d={d} />
          ))}
        </ul>
      )}
    </div>
  );
}

function BarisKelas({ d: kelas }: { d: KelasAdminDb }) {
  const { mapel, ustad, status } = kelas;
  const sisa = Math.max(kelas.kapasitas - kelas.terisi, 0);
  const tempat =
    kelas.mode === "privat_offline"
      ? "Di rumah murid"
      : kelas.platform
        ? labelPlatform[kelas.platform]
        : "Platform belum dipilih";

  return (
    <li
      className={cn(
        "px-4 py-4 sm:px-5",
        status === "selesai" && "text-muted-foreground",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
        <div className="min-w-0">
          <h2 className="font-sans text-lg font-semibold text-foreground">
            {kelas.judul}
          </h2>
          <p className="text-sm">
            {mapel.nama} · {ustad.nama}
          </p>
        </div>
        <span
          className={cn(
            "inline-flex items-center rounded-md border px-2 py-0.5 text-sm font-medium",
            gayaStatus[status],
          )}
        >
          {labelStatus[status]}
        </span>
      </div>
      <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-3">
        <div>
          <dt className="sr-only">Jadwal</dt>
          <dd>{formatRentangJadwal(kelas.mulaiPada, kelas.durasiMenit)}</dd>
        </div>
        <div>
          <dt className="sr-only">Cara belajar</dt>
          <dd>
            {labelModeKelas[kelas.mode]} · {tempat}
          </dd>
        </div>
        <div>
          <dt className="sr-only">Kursi</dt>
          <dd>
            {kelas.terisi}/{kelas.kapasitas} kursi terisi
            {status === "dibuka" && ` · sisa ${sisa}`}
          </dd>
        </div>
      </dl>
      {(kelas.tanpaTautan || kelas.menunggu > 0) && (
        <ul className="mt-2 space-y-1 text-sm font-medium text-foreground">
          {kelas.tanpaTautan && (
            <li className="text-destructive">
              Tautan meeting belum diisi. Murid belum bisa bergabung.
            </li>
          )}
          {kelas.menunggu > 0 && (
            <li>
              <Link
                href="/panel-admin/pendaftaran"
                className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-primary"
              >
                {kelas.menunggu} pendaftar menunggu keputusan
              </Link>
            </li>
          )}
        </ul>
      )}
      <Link
        href={`/panel-admin/kelas/${kelas.id}/ubah`}
        aria-label={`${status === "selesai" ? "Kelola" : "Ubah"} kelas ${kelas.judul}`}
        className="mt-1 inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
      >
        {status === "selesai" ? "Kelola kelas" : "Ubah kelas"}
      </Link>
      {kelas.platform === "ruang_kelas" && status !== "selesai" && (
        <Link
          href={`/kelas/${kelas.id}/ruang`}
          aria-label={`Buka ruang kelas ${kelas.judul}`}
          className="mt-1 ml-5 inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
        >
          Buka ruang kelas
        </Link>
      )}
    </li>
  );
}
