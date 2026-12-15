import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import {
  AksesAdminDitolak,
  MemuatPanelAdmin,
} from "@/components/panel-admin/akses-admin-ditolak";
import { KartuMetrik } from "@/components/panel-admin/kartu-metrik";
import { aksesPanelAdmin } from "@/lib/akses-admin";
import { ringkasanAdminDb } from "@/lib/data/ringkasan-admin";
import { formatJadwal } from "@/lib/format";
import { labelModeKelas } from "@/lib/mock/katalog";

export const metadata: Metadata = {
  title: "Panel Admin",
};

const tanggalDaftar = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  timeZone: "Asia/Jakarta",
});

const URL_PENDAFTARAN = "/panel-admin/pendaftaran";

export default function HalamanPanelAdmin() {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Suspense fallback={<MemuatPanelAdmin />}>
        <IsiPanelAdmin />
      </Suspense>
    </main>
  );
}

// Akses diperiksa sebelum data dibaca; selain admin tidak menerima datanya.
async function IsiPanelAdmin() {
  const akses = await aksesPanelAdmin();
  if (!akses.boleh) return <AksesAdminDitolak alasan={akses.alasan} />;
  const { metrik, menunggu, tanpaTautan } = await ringkasanAdminDb();

  const kelola = [
    {
      href: URL_PENDAFTARAN,
      label: "Pendaftaran",
      ket: "Setujui atau tolak pendaftaran murid",
    },
    {
      href: "/panel-admin/ustad",
      label: "Ustad & tarif per sesi",
      ket: `${metrik.ustad.total} ustad aktif`,
    },
    {
      href: "/panel-admin/murid",
      label: "Murid",
      ket: `${metrik.murid.total} murid aktif`,
    },
    {
      href: "/panel-admin/kelas",
      label: "Kelas",
      ket: `${metrik.kelasAktif.total} kelas belum berakhir`,
    },
    {
      href: "/panel-admin/mapel",
      label: "Mapel",
      ket: `${metrik.mapel.total} mapel dan sub-mapel`,
    },
    {
      href: "/panel-admin/pengaturan",
      label: "Tarif transport",
      ket: "Biaya per km untuk kelas di rumah murid",
    },
  ];

  return (
    <>
      <div className="max-w-2xl">
        <p className="font-medium text-muted-foreground">Panel Admin</p>
        <h1 className="text-3xl font-semibold text-primary sm:text-4xl">
          Ringkasan
        </h1>
        <p className="mt-3 text-lg text-muted-foreground">
          Jumlah data saat ini dan hal yang perlu ditindaklanjuti.
        </p>
      </div>

      <section aria-labelledby="judul-angka" className="mt-8">
        <h2 id="judul-angka" className="sr-only">
          Angka utama
        </h2>
        <ul className="grid grid-cols-1 gap-3 min-[400px]:grid-cols-2 lg:grid-cols-4">
          <li>
            <KartuMetrik
              label="Ustad aktif"
              nilai={metrik.ustad.total}
              keterangan={`${metrik.ustad.keRumah} bisa mengajar di rumah murid`}
            />
          </li>
          <li>
            <KartuMetrik
              label="Murid aktif"
              nilai={metrik.murid.total}
              keterangan={`${metrik.murid.disetujui} sudah disetujui di kelas`}
            />
          </li>
          <li>
            <KartuMetrik
              label="Kelas aktif"
              nilai={metrik.kelasAktif.total}
              keterangan={
                metrik.kelasAktif.penuh > 0
                  ? `${metrik.kelasAktif.penuh} sudah penuh`
                  : "Belum ada yang penuh"
              }
            />
          </li>
          <li>
            <KartuMetrik
              label="Pendaftaran menunggu"
              nilai={metrik.menunggu.total}
              sorot
              href={metrik.menunggu.total > 0 ? URL_PENDAFTARAN : undefined}
              keterangan={
                metrik.menunggu.terlamaPada
                  ? `Terlama sejak ${tanggalDaftar.format(new Date(metrik.menunggu.terlamaPada))}`
                  : "Semua sudah diputuskan"
              }
            />
          </li>
        </ul>
      </section>

      <div className="mt-10 space-y-10">
        <section
          id="menunggu"
          aria-labelledby="judul-menunggu"
          className="scroll-mt-6"
        >
          <h2 id="judul-menunggu" className="text-2xl font-semibold">
            Pendaftaran menunggu persetujuan
          </h2>
          <p className="mt-1 text-muted-foreground">
            Dari semua ustad, yang paling lama menunggu di atas. Ustad pengampu
            juga bisa memutuskan dari Panel Ustad.
          </p>
          {menunggu.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed p-5 text-muted-foreground">
              Tidak ada pendaftaran yang menunggu. Pendaftaran baru dari murid
              akan muncul di sini.
            </p>
          ) : (
            <>
              <ul className="mt-4 divide-y rounded-xl border bg-card">
                {menunggu.map((p) => (
                  <li key={p.id}>
                    <Link
                      href={URL_PENDAFTARAN}
                      className="block px-4 py-3 hover:bg-secondary/40 sm:px-5"
                    >
                      <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                        <span className="font-semibold">{p.murid.nama}</span>
                        <span className="text-sm text-muted-foreground">
                          Mendaftar{" "}
                          {tanggalDaftar.format(new Date(p.dibuatPada))}
                        </span>
                      </span>
                      <span className="block text-sm text-muted-foreground">
                        {p.kelas.judul} · {p.ustad.nama} ·{" "}
                        {labelModeKelas[p.kelas.mode]}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm">
                {metrik.menunggu.total > menunggu.length && (
                  <span className="text-muted-foreground">
                    Menampilkan {menunggu.length} dari {metrik.menunggu.total}
                    .{" "}
                  </span>
                )}
                <Link
                  href={URL_PENDAFTARAN}
                  className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
                >
                  Putuskan di halaman Pendaftaran
                </Link>
              </p>
            </>
          )}
        </section>

        <section aria-labelledby="judul-tautan">
          <h2 id="judul-tautan" className="text-2xl font-semibold">
            Kelas online tanpa tautan meeting
          </h2>
          <p className="mt-1 text-muted-foreground">
            Murid yang sudah disetujui tidak bisa masuk kelas ini sampai
            tautannya diisi.
          </p>
          {tanpaTautan.length === 0 ? (
            <p className="mt-4 rounded-xl border border-dashed p-5 text-muted-foreground">
              Semua kelas online sudah punya tautan meeting.
            </p>
          ) : (
            <ul className="mt-4 divide-y rounded-xl border bg-card">
              {tanpaTautan.map(({ kelas, ustad }) => (
                <li
                  key={kelas.id}
                  className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold">{kelas.judul}</p>
                    <p className="text-sm text-muted-foreground">
                      {ustad.nama} · {labelModeKelas[kelas.mode]} ·{" "}
                      {formatJadwal(kelas.mulaiPada)}
                    </p>
                  </div>
                  <Link
                    href={`/panel-admin/kelas/${encodeURIComponent(kelas.id)}/ubah`}
                    aria-label={`Isi tautan meeting ${kelas.judul}`}
                    className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
                  >
                    Isi tautan
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <nav aria-labelledby="judul-kelola">
          <h2 id="judul-kelola" className="text-2xl font-semibold">
            Kelola
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {kelola.map((k) => (
              <li key={k.href}>
                <Link
                  href={k.href}
                  className="block h-full min-h-11 rounded-xl border bg-card px-4 py-3 hover:border-primary hover:bg-secondary/40"
                >
                  <span className="block font-semibold text-primary">
                    {k.label}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {k.ket}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </>
  );
}
