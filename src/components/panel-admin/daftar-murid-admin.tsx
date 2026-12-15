"use client";

import Link from "next/link";
import { useState } from "react";
import type { MuridAdminDb } from "@/lib/data/admin-murid";
import { cn } from "@/lib/utils";
import { cocokTeks, KotakCari } from "./kotak-cari";
import {
  LabelNonaktif,
  PilihStatusAktif,
  TombolStatusAktif,
  useStatusAktif,
  type SaringAktif,
} from "./status-aktif";

const tanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function DaftarMuridAdmin({ data }: { data: MuridAdminDb[] }) {
  const [cari, setCari] = useState("");
  const [hanyaMenunggu, setHanyaMenunggu] = useState(false);
  const [saring, setSaring] = useState<SaringAktif>("semua");
  const [kabar, setKabar] = useState("");
  const status = useStatusAktif<MuridAdminDb>("murid");
  const cocok = data.filter(
    (m) =>
      (!hanyaMenunggu || m.jumlah.menunggu > 0) &&
      cocokTeks(cari, m.nama, m.wilayah, m.email, ...m.kelas),
  );
  const jumlahAktif = cocok.filter(status.aktif).length;
  const tampil = cocok.filter(
    (m) => saring === "semua" || status.aktif(m) === (saring === "aktif"),
  );

  return (
    <div className="mt-8">
      <div className="flex flex-col gap-4 rounded-xl border bg-card p-4 sm:flex-row sm:items-end sm:p-5">
        <KotakCari
          label="Cari nama, wilayah, email, atau kelas"
          contoh="Contoh: Depok"
          nilai={cari}
          onUbah={setCari}
        />
        <button
          type="button"
          aria-pressed={hanyaMenunggu}
          onClick={() => setHanyaMenunggu((v) => !v)}
          className={cn(
            "inline-flex min-h-11 items-center justify-center rounded-lg border px-4 font-medium",
            hanyaMenunggu
              ? "border-primary bg-primary text-primary-foreground"
              : "bg-card hover:border-primary hover:text-primary",
          )}
        >
          Hanya yang menunggu
        </button>
      </div>
      <div className="mt-3 rounded-xl border bg-card p-4 sm:p-5">
        <PilihStatusAktif
          nilai={saring}
          onUbah={setSaring}
          jumlah={{
            semua: cocok.length,
            aktif: jumlahAktif,
            nonaktif: cocok.length - jumlahAktif,
          }}
        />
      </div>
      <p className="mt-4 text-muted-foreground" aria-live="polite">
        {tampil.length} dari {data.length} murid
      </p>
      <p role="status" className="mt-1 font-medium text-primary empty:hidden">
        {kabar}
      </p>

      {tampil.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed p-5 text-muted-foreground">
          {data.length === 0
            ? "Belum ada murid. Murid muncul di sini setelah mendaftar sendiri, atau tekan “Tambah murid” untuk mendaftarkannya."
            : "Tidak ada murid yang cocok. Coba kata lain, pilih status Semua, atau matikan filter menunggu."}
        </p>
      ) : (
        <ul className="mt-3 divide-y rounded-xl border bg-card">
          {tampil.map((m) => {
            const aktif = status.aktif(m);
            return (
              <li
                key={m.id}
                className={cn("px-4 py-4 sm:px-5", !aktif && "bg-muted/40")}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h2 className="flex flex-wrap items-center gap-2 font-sans text-lg font-semibold">
                    {m.nama}
                    {!aktif && <LabelNonaktif />}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {m.pertamaDaftar
                      ? `Pertama mendaftar ${tanggal.format(new Date(m.pertamaDaftar))}`
                      : "Belum pernah mendaftar kelas"}
                  </p>
                </div>
                <p className="text-sm break-words text-muted-foreground">
                  {m.wilayah} · {m.email}
                  {m.telepon && ` · ${m.telepon}`}
                </p>
                <p className="text-sm text-muted-foreground">
                  {m.titikRumah
                    ? "Titik rumah sudah ditandai"
                    : "Titik rumah belum ditandai"}
                </p>
                {!aktif && (
                  <p className="mt-1 text-sm">
                    Tidak bisa masuk dan mendaftar kelas. Riwayat pendaftarannya
                    tetap tersimpan.
                  </p>
                )}
                <p className="mt-2 text-sm">
                  <span className="font-medium">
                    {m.jumlah.disetujui} disetujui
                  </span>
                  <span className="text-muted-foreground">
                    {" "}
                    · {m.jumlah.menunggu} menunggu · {m.jumlah.ditolak} ditolak
                  </span>
                </p>
                {m.kelas.length > 0 && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    Kelas:{" "}
                    <span className="text-foreground">
                      {m.kelas.join(", ")}
                    </span>
                  </p>
                )}
                <div className="mt-1 flex flex-wrap gap-x-5">
                  <Link
                    href={`/panel-admin/murid/${m.id}/ubah`}
                    className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
                  >
                    Ubah data
                  </Link>
                  <TombolStatusAktif
                    nama={m.nama}
                    aktif={aktif}
                    akibatNonaktif={`Murid langsung keluar dari semua perangkat, lalu tidak bisa masuk dan mendaftar kelas baru. ${
                      m.jumlah.disetujui + m.jumlah.menunggu > 0
                        ? `${m.jumlah.disetujui} pendaftaran disetujui dan ${m.jumlah.menunggu} menunggu tidak dibatalkan otomatis.`
                        : "Tidak ada pendaftaran berjalan yang terdampak."
                    }`}
                    akibatAktif="Murid bisa masuk dan mendaftar kelas lagi."
                    onUbah={async (v) => {
                      const galat = await status.simpan(m, v);
                      if (!galat) {
                        setKabar(
                          `${m.nama} ${v ? "diaktifkan kembali" : "dinonaktifkan"}.`,
                        );
                      }
                      return galat;
                    }}
                  />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
