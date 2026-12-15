"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import {
  formatJam,
  formatRupiah,
  formatTanggal,
  kunciHari,
  labelHari,
  selisihHari,
} from "@/lib/format";
import { labelModeKelas, labelPlatform } from "@/lib/tipe-katalog";
import { tautanAman } from "@/lib/mulai-kelas";
import type { KelasAmpu } from "@/lib/panel-ustad";
import { TombolMulaiKelas } from "./tombol-mulai-kelas";
import { cn } from "@/lib/utils";

// Jam yang diperbarui tiap 30 detik, agar tombol Mulai Kelas dan label "Sedang
// berlangsung" ikut berubah tanpa memuat ulang halaman. null saat render server.
let jamSekarang: number | null = null;
const bacaJam = () => (jamSekarang ??= Date.now());
const langgananJam = (beritahu: () => void) => {
  const t = setInterval(() => {
    jamSekarang = Date.now();
    beritahu();
  }, 30_000);
  return () => clearInterval(t);
};

const SATU_HARI = 86_400_000;
const NAMA_HARI = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});
const tglPendek = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

// Kunci "YYYY-MM-DD" (WIB) untuk hari Senin pada minggu yang memuat `kunci`.
function seninDari(kunci: string) {
  const ms = Date.parse(`${kunci}T00:00:00Z`);
  const mundur = (new Date(ms).getUTCDay() + 6) % 7;
  return ms - mundur * SATU_HARI;
}

const kunciDariMs = (ms: number) => new Date(ms).toISOString().slice(0, 10);

// Jadwal per pekan (Senin–Minggu, WIB). Awalnya pekan ini; ustad bisa pindah pekan.
export function JadwalMengajar({ kelas }: { kelas: KelasAmpu[] }) {
  const sekarang = useSyncExternalStore(langgananJam, bacaJam, () => null);
  const [geser, setGeser] = useState(0);

  if (sekarang === null) {
    return (
      <p role="status" className="mt-4 text-muted-foreground">
        Memuat jadwal…
      </p>
    );
  }

  const seninIni = seninDari(kunciHari(new Date(sekarang).toISOString()));
  const senin = seninIni + geser * 7 * SATU_HARI;
  const hari = Array.from({ length: 7 }, (_, i) =>
    kunciDariMs(senin + i * SATU_HARI),
  );
  const perHari = new Map<string, KelasAmpu[]>(hari.map((h) => [h, []]));
  for (const k of kelas) perHari.get(kunciHari(k.kelas.mulaiPada))?.push(k);
  const jumlah = hari.reduce((n, h) => n + perHari.get(h)!.length, 0);

  const akhirMinggu = senin + 7 * SATU_HARI;
  const berikutnya = kelas.find(
    (k) =>
      Date.parse(`${kunciHari(k.kelas.mulaiPada)}T00:00:00Z`) >= akhirMinggu,
  );
  const mingguBerikutnya = berikutnya
    ? Math.round(
        (seninDari(kunciHari(berikutnya.kelas.mulaiPada)) - seninIni) /
          (7 * SATU_HARI),
      )
    : null;

  const judulMinggu =
    geser === 0
      ? "Pekan ini"
      : geser === 1
        ? "Pekan depan"
        : geser === -1
          ? "Pekan lalu"
          : null;
  const tombol =
    "inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary";

  return (
    <div className="mt-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-secondary/60 p-3 sm:p-4">
        <p aria-live="polite">
          <span className="block font-semibold">
            {judulMinggu ?? "Pekan"} · {tglPendek.format(senin)} –{" "}
            {tglPendek.format(akhirMinggu - SATU_HARI)}
          </span>
          <span className="text-sm text-muted-foreground">
            {jumlah > 0 ? `${jumlah} kelas` : "Tidak ada kelas"}
          </span>
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={tombol}
            onClick={() => setGeser((g) => g - 1)}
          >
            ‹ Sebelumnya
          </button>
          {geser !== 0 && (
            <button
              type="button"
              className={tombol}
              onClick={() => setGeser(0)}
            >
              Pekan ini
            </button>
          )}
          <button
            type="button"
            className={tombol}
            onClick={() => setGeser((g) => g + 1)}
          >
            Berikutnya ›
          </button>
        </div>
      </div>

      {jumlah === 0 && (
        <div className="mt-4 rounded-xl border border-dashed p-5 text-muted-foreground">
          {berikutnya && mingguBerikutnya !== null ? (
            <>
              <p>
                Tidak ada kelas pada pekan ini. Kelas berikutnya:{" "}
                <span className="font-medium text-foreground">
                  {berikutnya.kelas.judul}
                </span>
                , {formatTanggal(berikutnya.kelas.mulaiPada)}.
              </p>
              <button
                type="button"
                className={cn(tombol, "mt-3")}
                onClick={() => setGeser(mingguBerikutnya)}
              >
                Lihat pekan itu
              </button>
            </>
          ) : (
            <p>
              Tidak ada kelas pada pekan ini, dan belum ada kelas berikutnya.
              Admin membuat kelas untuk mapel yang Anda ampu; jadwalnya akan
              muncul di sini.
            </p>
          )}
        </div>
      )}

      {jumlah > 0 && (
        <ol className="mt-4 space-y-5">
          {hari.map((h) => {
            const isi = perHari.get(h)!;
            const ms = Date.parse(`${h}T00:00:00Z`);
            const selisih = selisihHari(sekarang, `${h}T12:00:00+07:00`);
            return (
              <li key={h}>
                <h3 className="mb-2 flex flex-wrap items-baseline gap-x-3 font-sans text-lg font-semibold">
                  {NAMA_HARI.format(ms)}
                  {selisih >= 0 && selisih <= 1 && (
                    <span className="text-sm font-medium text-primary">
                      {labelHari(selisih)}
                    </span>
                  )}
                </h3>
                {isi.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Tidak ada kelas.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {isi.map((k) => (
                      <li key={k.kelas.id}>
                        <KartuKelasAmpu {...k} sekarang={sekarang} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function KartuKelasAmpu({
  kelas,
  mapel,
  peserta,
  menunggu,
  sekarang,
}: KelasAmpu & { sekarang: number }) {
  const mulai = Date.parse(kelas.mulaiPada);
  const selesai = mulai + kelas.durasiMenit * 60_000;
  const lewat = selesai <= sekarang;
  const berlangsung = mulai <= sekarang && !lewat;
  const privat = kelas.mode !== "online_grup";
  const diRumah = kelas.mode === "privat_offline";
  const murid = peserta[0];

  return (
    <article
      className={cn(
        "rounded-xl border bg-card p-5",
        berlangsung && "border-primary/50",
        lewat && "bg-muted/50",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
        <div className="min-w-0">
          <h4 className="font-heading text-xl font-semibold">{kelas.judul}</h4>
          <p className="text-sm text-muted-foreground">
            {mapel.nama} · {labelModeKelas[kelas.mode]}
            {kelas.platform && ` via ${labelPlatform[kelas.platform]}`}
          </p>
        </div>
        {menunggu > 0 && (
          <a
            href="#perlu-keputusan"
            className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline underline-offset-4"
          >
            {menunggu} pendaftar menunggu
          </a>
        )}
      </div>

      <p className="mt-3 text-base font-medium">
        {formatJam(kelas.mulaiPada)}–
        {formatJam(new Date(selesai).toISOString())} WIB
        {lewat && (
          <span className="ml-2 text-sm font-normal text-muted-foreground">
            Sudah berakhir
          </span>
        )}
        {berlangsung && (
          <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-sm text-accent-foreground">
            Sedang berlangsung
          </span>
        )}
      </p>

      <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted-foreground">
            {privat ? "Murid" : "Peserta"}
          </dt>
          <dd className="font-medium">
            {privat
              ? murid
                ? `${murid.murid.nama} (${murid.murid.wilayah})`
                : "Belum ada murid yang disetujui"
              : `${kelas.terisi} dari ${kelas.kapasitas} kursi terisi`}
          </dd>
        </div>
        <div>
          <dt className="text-muted-foreground">
            {diRumah ? "Tempat" : "Tautan meeting"}
          </dt>
          <dd className="font-medium">
            {diRumah ? (
              murid ? (
                <>
                  Rumah murid di {murid.murid.wilayah}
                  {murid.transport && (
                    <span className="block font-normal text-muted-foreground">
                      {murid.transport.jarakKm.toLocaleString("id-ID")} km ·
                      transport {formatRupiah(murid.transport.biaya)} dibayar
                      murid ·{" "}
                      <Link
                        href={`/panel-ustad/transport#${murid.id}`}
                        className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
                      >
                        Rincian & peta
                      </Link>
                    </span>
                  )}
                </>
              ) : (
                "Menunggu murid disetujui"
              )
            ) : (
              <AlamatTautan url={kelas.linkMeeting} />
            )}
          </dd>
        </div>
      </dl>

      {!diRumah && <TombolMulaiKelas kelas={kelas} sekarang={sekarang} />}

      <Link
        href={`/panel-ustad/murid?kelas=${kelas.id}`}
        className="mt-2 inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
      >
        Lihat daftar murid kelas ini
      </Link>
    </article>
  );
}

// Alamat tautan sebagai teks, agar ustad bisa mencocokkan ruang meeting-nya. Tautan dibuka
// lewat tombol Mulai Kelas.
function AlamatTautan({ url }: { url?: string | null }) {
  const aman = tautanAman(url);
  if (!aman) {
    return (
      <span className="text-destructive">
        {url ? "Tautan tidak valid." : "Belum diisi."} Hubungi admin.
      </span>
    );
  }
  return (
    <span className="break-all">
      {aman.host}
      {aman.pathname}
    </span>
  );
}
