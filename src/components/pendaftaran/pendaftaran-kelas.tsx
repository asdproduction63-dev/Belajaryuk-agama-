"use client";

import Link from "next/link";
import { useState } from "react";
import { formatJadwal, formatRupiah } from "@/lib/format";
import type { DetailKelas } from "@/lib/katalog";
import {
  labelModeKelas,
  labelPlatform,
  tarifTransportPerKm,
} from "@/lib/mock/katalog";
import { cn } from "@/lib/utils";
import { hapusPendaftaranTiruan } from "@/lib/pendaftaran";
import { FormPendaftaran } from "./form-pendaftaran";

function sisaKursi(d: DetailKelas) {
  return d.kelas.kapasitas - d.kelas.terisi;
}

export function PendaftaranKelas({
  pilihan,
  awalId,
}: {
  // Kelas yang bisa dipilih (mapel sama), termasuk kelas awal. Sudah urut jadwal.
  pilihan: DetailKelas[];
  awalId: string;
}) {
  const [aktifId, setAktifId] = useState(awalId);
  const aktif = pilihan.find((p) => p.kelas.id === aktifId) ?? pilihan[0];

  function pilih(id: string) {
    setAktifId(id);
    // Samakan alamat halaman dengan kelas yang dipilih, tanpa memuat ulang halaman.
    window.history.replaceState(null, "", `/kelas/${id}/daftar`);
  }

  const { kelas, mapel, ustad, tarifPerSesi } = aktif;
  const penuh = sisaKursi(aktif) <= 0;
  const diRumah = kelas.mode === "privat_offline";
  const adaPilihanLain = pilihan.length > 1;

  return (
    <div className="mt-8 grid gap-8 md:grid-cols-[1fr_1.2fr] md:items-start">
      <div className="space-y-6">
        <section
          aria-labelledby="judul-ringkasan"
          aria-live="polite"
          className="rounded-xl border-2 border-primary bg-card p-5 sm:p-6"
        >
          <p className="text-sm font-semibold text-primary">
            Kelas yang Anda pilih
          </p>
          <h2 id="judul-ringkasan" className="mt-1 text-2xl font-semibold">
            {kelas.judul}
          </h2>
          <dl className="mt-4 space-y-3">
            <BarisInfo label="Mapel">
              <Link
                href={`/katalog/mapel/${mapel.id}`}
                className="text-primary underline underline-offset-4"
              >
                {mapel.nama}
              </Link>
            </BarisInfo>
            <BarisInfo label="Ustad">
              <Link
                href={`/katalog/ustad/${ustad.id}`}
                className="text-primary underline underline-offset-4"
              >
                {ustad.nama}
              </Link>
            </BarisInfo>
            <BarisInfo label="Jadwal">
              {formatJadwal(kelas.mulaiPada)} · {kelas.durasiMenit} menit
            </BarisInfo>
            <BarisInfo label="Cara belajar">
              {labelModeKelas[kelas.mode]}
              {kelas.platform && ` via ${labelPlatform[kelas.platform]}`}
            </BarisInfo>
            <BarisInfo label="Kursi">
              <TeksKursi detail={aktif} />
            </BarisInfo>
            {tarifPerSesi !== null && (
              <BarisInfo label="Tarif">
                <span className="font-semibold">
                  {formatRupiah(tarifPerSesi)}
                </span>{" "}
                per sesi
              </BarisInfo>
            )}
          </dl>
          {diRumah && (
            <p className="mt-5 rounded-lg bg-muted px-4 py-3 text-sm">
              Ustad datang ke rumah Anda. Ada tambahan biaya transport{" "}
              {formatRupiah(tarifTransportPerKm)} per km dari lokasi ustad;
              rinciannya disampaikan sebelum pendaftaran disetujui.
            </p>
          )}
        </section>

        {adaPilihanLain && (
          <fieldset>
            <legend className="text-lg font-semibold">
              Jadwal lain untuk {mapel.nama}
            </legend>
            <p className="text-sm text-muted-foreground">
              Pilih jika waktu di atas kurang cocok.
            </p>
            <div className="mt-3 space-y-2">
              {pilihan.map((p) => {
                const dipilih = p.kelas.id === aktif.kelas.id;
                const opsiPenuh = sisaKursi(p) <= 0;
                return (
                  <label
                    key={p.kelas.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-lg border bg-card p-4 has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring/50",
                      dipilih
                        ? "border-primary bg-secondary"
                        : "hover:border-primary/60",
                      opsiPenuh && "cursor-not-allowed opacity-60",
                    )}
                  >
                    <input
                      type="radio"
                      name="pilihan-kelas"
                      value={p.kelas.id}
                      checked={dipilih}
                      disabled={opsiPenuh}
                      onChange={() => pilih(p.kelas.id)}
                      className="mt-1 size-5 shrink-0 accent-primary"
                    />
                    <span className="min-w-0">
                      <span className="block font-medium">
                        {p.kelas.judul}
                        {dipilih && (
                          <span className="ml-2 rounded bg-primary px-1.5 py-0.5 text-xs font-semibold text-primary-foreground">
                            Dipilih
                          </span>
                        )}
                      </span>
                      <span className="block text-sm text-muted-foreground">
                        {formatJadwal(p.kelas.mulaiPada)} · {p.ustad.nama}
                      </span>
                      <span className="block text-sm">
                        {labelModeKelas[p.kelas.mode]} ·{" "}
                        <TeksKursi detail={p} />
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        )}
      </div>

      <section aria-label="Formulir pendaftaran">
        {penuh ? (
          <div className="rounded-xl border border-dashed p-6">
            <p className="text-lg font-medium">Kelas ini sudah penuh</p>
            <p className="mt-1 text-muted-foreground">
              {pilihan.some((p) => sisaKursi(p) > 0)
                ? "Pilih jadwal lain yang masih ada kursinya, atau lihat kelas lain."
                : `Lihat kelas lain dari ${ustad.nama} atau mapel lain.`}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Link
                href={`/katalog/ustad/${ustad.id}`}
                className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
              >
                Profil {ustad.nama}
              </Link>
              <Link
                href="/jadwal"
                className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
              >
                Jadwal kelas lain
              </Link>
            </div>
          </div>
        ) : (
          <>
            <CatatanContoh />
            {/* key: form dimulai ulang bila kelas diganti, agar persetujuan tarif dicentang lagi. */}
            <FormPendaftaran
              key={kelas.id}
              kelasId={kelas.id}
              judulKelas={kelas.judul}
              tarifPerSesi={tarifPerSesi}
              diRumah={diRumah}
              ringkasan={[
                {
                  label: "Jadwal",
                  nilai: `${formatJadwal(kelas.mulaiPada)} · ${kelas.durasiMenit} menit`,
                },
                { label: "Ustad", nilai: ustad.nama },
                {
                  label: "Cara belajar",
                  nilai:
                    labelModeKelas[kelas.mode] +
                    (kelas.platform
                      ? ` via ${labelPlatform[kelas.platform]}`
                      : ""),
                },
              ]}
            />
          </>
        )}
      </section>
    </div>
  );
}

function TeksKursi({ detail }: { detail: DetailKelas }) {
  const sisa = sisaKursi(detail);
  if (sisa <= 0)
    return <span className="font-semibold text-destructive">Penuh</span>;
  if (detail.kelas.kapasitas === 1) return <>Privat, 1 murid</>;
  return (
    <>
      Sisa {sisa} dari {detail.kelas.kapasitas} kursi
    </>
  );
}

function BarisInfo({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[7rem_1fr] gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function CatatanContoh() {
  return (
    <div className="mb-5 rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
      Masuk akun murid belum tersedia; pendaftaran di halaman ini masih contoh
      dan hanya tersimpan di browser ini.{" "}
      <button
        type="button"
        onClick={hapusPendaftaranTiruan}
        className="min-h-11 font-medium text-foreground underline underline-offset-4 sm:min-h-0"
      >
        Hapus semua pendaftaran contoh
      </button>
    </div>
  );
}
