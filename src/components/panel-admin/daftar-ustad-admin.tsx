"use client";

import Link from "next/link";
import { useState } from "react";
import type { UstadAdminDb } from "@/lib/data/admin-ustad";
import { formatRupiah } from "@/lib/format";
import { labelModeMengajar } from "@/lib/mock/katalog";
import { cn } from "@/lib/utils";
import { cocokTeks, KotakCari } from "./kotak-cari";
import {
  LabelNonaktif,
  PilihStatusAktif,
  TombolStatusAktif,
  useStatusAktif,
  type SaringAktif,
} from "./status-aktif";

export function DaftarUstadAdmin({ data }: { data: UstadAdminDb[] }) {
  const [cari, setCari] = useState("");
  const [saring, setSaring] = useState<SaringAktif>("semua");
  const [kabar, setKabar] = useState("");
  const status = useStatusAktif<UstadAdminDb>("ustad");
  const cocokCari = data.filter((u) =>
    cocokTeks(
      cari,
      u.nama,
      u.wilayah,
      u.email,
      ...u.mengampu.map((a) => a.mapelNama),
    ),
  );
  const jumlahAktif = cocokCari.filter(status.aktif).length;
  const tampil = cocokCari.filter(
    (u) => saring === "semua" || status.aktif(u) === (saring === "aktif"),
  );

  return (
    <div className="mt-8">
      <div className="rounded-xl border bg-card p-4 sm:p-5">
        <KotakCari
          label="Cari nama, wilayah, email, atau mapel"
          contoh="Contoh: Tahsin"
          nilai={cari}
          onUbah={setCari}
        />
        <div className="mt-4">
          <PilihStatusAktif
            nilai={saring}
            onUbah={setSaring}
            jumlah={{
              semua: cocokCari.length,
              aktif: jumlahAktif,
              nonaktif: cocokCari.length - jumlahAktif,
            }}
          />
        </div>
      </div>
      <p className="mt-4 text-muted-foreground" aria-live="polite">
        {tampil.length} dari {data.length} ustad
      </p>
      <p role="status" className="mt-1 font-medium text-primary empty:hidden">
        {kabar}
      </p>

      {tampil.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed p-5 text-muted-foreground">
          {data.length === 0
            ? "Belum ada ustad. Tekan “Tambah ustad” untuk membuat profil dan akun masuk ustad pertama."
            : "Tidak ada ustad yang cocok. Coba kata lain atau pilih status Semua."}
        </p>
      ) : (
        <ul className="mt-3 divide-y rounded-xl border bg-card">
          {tampil.map((u) => {
            const aktif = status.aktif(u);
            const perluTitik =
              !u.punyaLokasi && u.mengampu.some((a) => a.mode !== "online");
            return (
              <li
                key={u.id}
                className={cn("px-4 py-4 sm:px-5", !aktif && "bg-muted/40")}
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h2 className="flex flex-wrap items-center gap-2 font-sans text-lg font-semibold">
                    {u.nama}
                    {!aktif && <LabelNonaktif />}
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    {u.kelasAktif} kelas aktif
                    {u.menunggu > 0 && (
                      <span className="font-medium text-foreground">
                        {" "}
                        · {u.menunggu} pendaftaran menunggu
                      </span>
                    )}
                  </p>
                </div>
                <p className="text-sm break-words text-muted-foreground">
                  {u.wilayah} · {u.email}
                  {u.telepon && ` · ${u.telepon}`}
                </p>
                {!aktif && (
                  <p className="mt-1 text-sm">
                    Tidak tampil di katalog dan tidak bisa dipilih untuk kelas
                    baru.
                  </p>
                )}
                {perluTitik && (
                  <p className="mt-1 text-sm font-medium text-destructive">
                    Titik berangkat belum ditandai, padahal ustad ini mengajar
                    di rumah murid. Lengkapi lewat Ubah data.
                  </p>
                )}
                {u.mengampu.length === 0 ? (
                  <p className="mt-2 text-sm text-muted-foreground">
                    Belum ada mapel yang diampu.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-1 text-sm">
                    {u.mengampu.map((a) => (
                      <li key={a.mapelId} className="flex flex-wrap gap-x-2">
                        <span className="font-medium">{a.mapelNama}</span>
                        <span className="text-muted-foreground">
                          {labelModeMengajar[a.mode]} ·{" "}
                          {formatRupiah(a.tarifPerSesi)}/sesi
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-1 flex flex-wrap gap-x-5">
                  <Link
                    href={`/panel-admin/ustad/${u.id}/ubah`}
                    className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
                  >
                    Ubah data dan tarif
                  </Link>
                  {aktif && (
                    <Link
                      href={`/katalog/ustad/${u.id}`}
                      className="inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-primary"
                    >
                      Lihat profil publik
                    </Link>
                  )}
                  <TombolStatusAktif
                    nama={u.nama}
                    aktif={aktif}
                    akibatNonaktif={`Ustad tidak tampil di katalog, tidak bisa dipilih untuk kelas baru, dan tidak bisa membuka Panel Ustad. ${
                      u.kelasAktif > 0
                        ? `${u.kelasAktif} kelas aktifnya tetap berjalan; pindahkan ke ustad lain bila perlu.`
                        : "Tidak ada kelas aktif yang terdampak."
                    }`}
                    akibatAktif="Ustad tampil lagi di katalog dan bisa dipilih untuk kelas baru."
                    onUbah={async (v) => {
                      const galat = await status.simpan(u, v);
                      if (!galat) {
                        setKabar(
                          `${u.nama} ${v ? "diaktifkan kembali" : "dinonaktifkan"}.`,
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
