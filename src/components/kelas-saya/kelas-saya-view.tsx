"use client";

import Link from "next/link";
import { useSyncExternalStore, type ReactNode } from "react";
import {
  formatRentangJadwal,
  formatTanggal,
  kunciHari,
  labelHari,
  selisihHari,
} from "@/lib/format";
import type { PendaftaranMurid } from "@/lib/data/pendaftaran";
import { labelModeKelas, labelPlatform } from "@/lib/tipe-katalog";
import { alamatRuangKelas, jendelaKelas } from "@/lib/mulai-kelas";
import {
  keteranganStatus,
  LabelStatus,
} from "@/components/pendaftaran/label-status";
import type { StatusBayar, StatusPendaftaran } from "@/lib/pendaftaran";
import {
  BadgeStatusBayar,
  keteranganStatusBayar,
} from "@/components/biaya/badge-status-bayar";
import { RincianBiaya } from "@/components/biaya/rincian-biaya";
import { RingkasanTagihan } from "./ringkasan-tagihan";
import { StatusPembayaran } from "./status-pembayaran";
import { TautanMeeting } from "./tautan-meeting";
import { cn } from "@/lib/utils";

// Satu pendaftaran milik murid yang masuk, dibaca server (src/lib/data/pendaftaran.ts).
type Baris = PendaftaranMurid;

const waktuKirim = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

// Waktu saat halaman dibuka di browser (null saat render server), dibaca sekali lalu tetap,
// untuk memindahkan kelas yang sudah berakhir ke Riwayat.
let waktuBuka: number | null = null;
const waktuDibuka = () => (waktuBuka ??= Date.now());
const tanpaLangganan = () => () => {};

// "aktif" = halaman utama Kelas Saya (jadwal mendatang & menunggu); "riwayat" = halaman
// /kelas-saya/riwayat (kelas selesai & pendaftaran ditolak).
export function KelasSayaView({
  daftar,
  tampilan = "aktif",
}: {
  daftar: PendaftaranMurid[];
  tampilan?: "aktif" | "riwayat";
}) {
  const sekarang = useSyncExternalStore(
    tanpaLangganan,
    waktuDibuka,
    () => null,
  );

  if (sekarang === null) {
    return (
      <p role="status" className="mt-8 text-muted-foreground">
        Memuat pendaftaran Anda…
      </p>
    );
  }

  const baris: Baris[] = daftar.map((p) => {
    // Kelas disetujui yang waktunya sudah lewat ditampilkan sebagai selesai.
    const berakhir =
      Date.parse(p.kelas.mulaiPada) + p.kelas.durasiMenit * 60_000 <= sekarang;
    return p.status === "disetujui" && berakhir
      ? { ...p, status: "selesai" as const }
      : p;
  });

  if (baris.length === 0) {
    return (
      <div className="mt-8 rounded-xl border bg-card p-6">
        <h2 className="text-2xl font-semibold">Anda belum mendaftar kelas</h2>
        <p className="mt-2 text-muted-foreground">
          Pilih mapel dan ustad di katalog, atau langsung cari jadwal yang
          cocok. Kelas yang Anda daftari akan muncul di sini beserta statusnya.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link
            href="/jadwal"
            className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Lihat jadwal kelas
          </Link>
          <Link
            href="/katalog"
            className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
          >
            Buka katalog
          </Link>
        </div>
      </div>
    );
  }

  const menurutJadwal = (a: Baris, b: Baris) =>
    a.kelas.mulaiPada.localeCompare(b.kelas.mulaiPada);
  const disetujui = baris
    .filter((b) => b.status === "disetujui")
    .sort(menurutJadwal);
  const menunggu = baris
    .filter((b) => b.status === "menunggu")
    .sort(menurutJadwal);
  // Riwayat: terbaru dulu (menurut jadwal kelas).
  const terbaruDulu = (a: Baris, b: Baris) => menurutJadwal(b, a);
  const selesai = baris.filter((b) => b.status === "selesai").sort(terbaruDulu);
  const ditolak = baris.filter((b) => b.status === "ditolak").sort(terbaruDulu);
  const jumlahRiwayat = selesai.length + ditolak.length;

  const penjelasanStatus = (
    <details className="rounded-xl border bg-card px-5 py-3">
      <summary className="min-h-11 cursor-pointer content-center font-medium">
        Arti setiap status
      </summary>
      <dl className="mt-2 space-y-3 pb-2">
        {(
          ["menunggu", "disetujui", "ditolak", "selesai"] as StatusPendaftaran[]
        ).map((s) => (
          <div
            key={s}
            className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3"
          >
            <dt className="sm:w-56 sm:shrink-0">
              <LabelStatus status={s} />
            </dt>
            <dd className="text-sm text-muted-foreground">
              {keteranganStatus[s]}
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 border-t pt-3 font-medium">Status pembayaran</p>
      <dl className="mt-2 space-y-3 pb-2">
        {(["belum_bayar", "menunggu_verifikasi", "lunas"] as StatusBayar[]).map(
          (s) => (
            <div
              key={s}
              className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-3"
            >
              <dt className="sm:w-56 sm:shrink-0">
                <BadgeStatusBayar status={s} />
              </dt>
              <dd className="text-sm text-muted-foreground">
                {keteranganStatusBayar[s]}
              </dd>
            </div>
          ),
        )}
      </dl>
    </details>
  );

  const kaki = (
    <p className="border-t pt-6 text-sm">
      Ingin belajar mapel lain?{" "}
      <Link
        href="/jadwal"
        className="font-medium text-primary underline underline-offset-4"
      >
        Lihat jadwal kelas
      </Link>
    </p>
  );

  if (tampilan === "riwayat") {
    return (
      <div className="mt-8 space-y-10">
        <Link
          href="/kelas-saya"
          className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
        >
          ← Kembali ke Kelas Saya
        </Link>
        <Bagian
          id="selesai"
          judul="Kelas selesai"
          keterangan="Kelas yang sudah Anda ikuti, terbaru di atas."
          kosong="Belum ada kelas yang selesai. Kelas yang sudah Anda ikuti pindah ke sini setelah waktunya lewat."
          daftar={selesai}
        />
        <Bagian
          id="ditolak"
          judul="Pendaftaran ditolak"
          keterangan="Alasannya tertulis di setiap kartu. Anda bisa mendaftar jadwal lain."
          kosong="Tidak ada pendaftaran yang ditolak."
          daftar={ditolak}
        />
        {penjelasanStatus}
        {kaki}
      </div>
    );
  }

  return (
    <div className="anim-susul space-y-12">
      <RingkasanTagihan
        daftar={[...disetujui, ...selesai].map((b) => ({
          pendaftaran: b,
          judulKelas: b.kelas.judul,
        }))}
      />

      {penjelasanStatus}

      <nav aria-label="Ringkasan status" className="flex flex-wrap gap-2">
        <TautanRingkas
          href="#disetujui"
          label="Disetujui"
          jumlah={disetujui.length}
        />
        <TautanRingkas
          href="#menunggu"
          label="Menunggu"
          jumlah={menunggu.length}
        />
        <TautanRingkas
          href="/kelas-saya/riwayat"
          label="Riwayat"
          jumlah={jumlahRiwayat}
        />
      </nav>

      <Bagian
        sekarang={sekarang}
        perHari
        id="disetujui"
        judul="Kelas yang akan datang"
        keterangan="Pendaftaran sudah disetujui. Simpan jadwalnya dan buka tautan meeting saat kelas mulai."
        kosong={
          menunggu.length > 0 ? (
            <>
              Belum ada kelas yang disetujui. Pendaftaran Anda masih diperiksa;
              lihat bagian{" "}
              <a
                href="#menunggu"
                className="font-medium text-primary underline underline-offset-4"
              >
                Menunggu persetujuan
              </a>
              .
            </>
          ) : (
            <>
              Belum ada kelas yang disetujui.{" "}
              <Link
                href="/jadwal"
                className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4 sm:min-h-0"
              >
                Cari jadwal kelas
              </Link>
            </>
          )
        }
        daftar={disetujui}
      />
      <Bagian
        id="menunggu"
        judul="Menunggu persetujuan"
        keterangan="Admin atau ustad sedang memeriksa pendaftaran ini."
        kosong={
          <>
            Tidak ada pendaftaran yang sedang menunggu. Ingin menambah kelas?{" "}
            <Link
              href="/jadwal"
              className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4 sm:min-h-0"
            >
              Lihat jadwal
            </Link>
          </>
        }
        daftar={menunggu}
      />

      <Link
        href="/kelas-saya/riwayat"
        className="flex min-h-11 items-center justify-between gap-4 rounded-xl border bg-card px-5 py-4 hover:border-primary"
      >
        <span>
          <span className="block font-semibold">Riwayat kelas</span>
          <span className="block text-sm text-muted-foreground">
            {jumlahRiwayat > 0
              ? `${selesai.length} kelas selesai, ${ditolak.length} pendaftaran ditolak`
              : "Belum ada kelas yang selesai atau ditolak"}
          </span>
        </span>
        <span aria-hidden className="text-primary">
          Lihat
        </span>
      </Link>

      {kaki}
    </div>
  );
}

function TautanRingkas({
  href,
  label,
  jumlah,
}: {
  href: string;
  label: string;
  jumlah: number;
}) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center gap-2 rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
    >
      {label}
      <span className="rounded bg-muted px-1.5 text-sm tabular-nums">
        {jumlah}
      </span>
    </Link>
  );
}

function Bagian({
  sekarang,
  perHari = false,
  id,
  judul,
  keterangan,
  kosong,
  daftar,
}: {
  id: string;
  judul: string;
  keterangan: string;
  kosong: ReactNode;
  daftar: Baris[];
  sekarang?: number;
  // Kelompokkan kartu per hari (daftar sudah urut waktu mulai), untuk jadwal mendatang.
  perHari?: boolean;
}) {
  const kelompok: { kunci: string; iso: string; isi: Baris[] }[] = [];
  for (const b of daftar) {
    const kunci = perHari ? kunciHari(b.kelas.mulaiPada) : "semua";
    const akhir = kelompok.at(-1);
    if (akhir?.kunci === kunci) akhir.isi.push(b);
    else kelompok.push({ kunci, iso: b.kelas.mulaiPada, isi: [b] });
  }

  return (
    <section id={id} aria-labelledby={`judul-${id}`} className="scroll-mt-6">
      <h2 id={`judul-${id}`} className="text-2xl font-semibold">
        {judul}
      </h2>
      <p className="mt-1 text-muted-foreground">{keterangan}</p>
      {daftar.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed p-5 text-muted-foreground">
          {kosong}
        </p>
      ) : (
        <div className="mt-4 space-y-6">
          {kelompok.map((k) => (
            <div key={k.kunci}>
              {perHari && sekarang !== undefined && (
                <h3 className="mb-2 flex flex-wrap items-baseline gap-x-3 font-sans text-lg font-semibold">
                  {formatTanggal(k.iso)}
                  <span className="text-sm font-medium text-primary">
                    {labelHari(selisihHari(sekarang, k.iso))}
                  </span>
                </h3>
              )}
              <ul className="space-y-3">
                {k.isi.map((b) => (
                  <li key={b.id}>
                    <KartuPendaftaran
                      p={b}
                      sekarang={sekarang}
                      judulH4={perHari}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function KartuPendaftaran({
  p,
  sekarang,
  judulH4 = false,
}: {
  p: Baris;
  sekarang?: number;
  judulH4?: boolean;
}) {
  const Judul = judulH4 ? "h4" : "h3";
  const { kelas } = p;
  const mapel = { id: kelas.mapelId, nama: kelas.mapelNama };
  const ustad = { id: kelas.ustadId, nama: kelas.ustadNama };
  const disetujui = p.status === "disetujui";
  const berlangsung =
    disetujui &&
    sekarang !== undefined &&
    Date.parse(kelas.mulaiPada) <= sekarang;
  const diRumah = kelas.mode === "privat_offline";

  return (
    <article
      id={`pendaftaran-${p.id}`}
      className={cn(
        "scroll-mt-6 rounded-xl border bg-card p-5 sm:p-6",
        disetujui && "border-primary/50",
        p.status === "ditolak" && "bg-muted/50",
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <Judul className="font-heading text-xl font-semibold">
            {kelas.judul}
          </Judul>
          <p className="text-sm">
            <Link
              href={`/katalog/mapel/${mapel.id}`}
              className="text-primary underline underline-offset-4"
            >
              {mapel.nama}
            </Link>
            {" · "}
            <Link
              href={`/katalog/ustad/${ustad.id}`}
              className="underline underline-offset-4 hover:text-primary"
            >
              {ustad.nama}
            </Link>
          </p>
        </div>
        <LabelStatus status={p.status} />
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
        <div>
          <dt className="sr-only">Jadwal</dt>
          <dd className="text-base font-medium">
            {formatRentangJadwal(kelas.mulaiPada, kelas.durasiMenit)}
            {berlangsung && (
              <span className="ml-2 rounded bg-accent px-1.5 py-0.5 text-sm text-accent-foreground">
                Sedang berlangsung
              </span>
            )}
          </dd>
        </div>
        <div>
          <dt className="sr-only">Cara belajar</dt>
          <dd className="text-muted-foreground">
            {labelModeKelas[kelas.mode]}
            {kelas.platform && ` via ${labelPlatform[kelas.platform]}`} ·{" "}
            {kelas.durasiMenit} menit
          </dd>
        </div>
      </dl>

      {p.alasanDitolak && (
        <p className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          Alasan: {p.alasanDitolak}
        </p>
      )}
      {p.catatan && (
        <p className="mt-3 text-sm text-muted-foreground">
          Catatan Anda: <span className="text-foreground">{p.catatan}</span>
        </p>
      )}

      {p.status !== "ditolak" && (
        <section
          aria-label="Rincian biaya"
          className="mt-4 rounded-lg bg-secondary/60 p-4"
        >
          <p className="font-semibold">Rincian biaya per pertemuan</p>
          <RincianBiaya
            className="mt-3"
            tarifKelas={p.tarifKelas}
            keRumah={diRumah}
            transport={p.transport}
          />
          {diRumah && (
            <p className="mt-3 text-sm text-muted-foreground">
              {p.transport
                ? `Biaya transport final, dihitung ${waktuKirim.format(new Date(p.transport.dihitungPada))} dengan tarif yang berlaku waktu itu.`
                : "Admin akan menghubungi Anda untuk memastikan alamat rumah."}
            </p>
          )}
        </section>
      )}

      <StatusPembayaran
        pendaftaranId={p.id}
        judulKelas={kelas.judul}
        tagihan={p.tagihan}
        statusPendaftaran={p.status}
      />

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        {disetujui && kelas.platform === "ruang_kelas" && (
          <MasukRuang
            kelasId={kelas.id}
            mulaiPada={kelas.mulaiPada}
            durasiMenit={kelas.durasiMenit}
            sekarang={sekarang}
          />
        )}
        {disetujui && kelas.linkMeeting && kelas.platform !== "ruang_kelas" && (
          <TautanMeeting url={kelas.linkMeeting} platform={kelas.platform} />
        )}
        {disetujui &&
          !kelas.linkMeeting &&
          kelas.platform !== "ruang_kelas" && (
            <p className="text-sm text-muted-foreground">
              {diRumah
                ? "Ustad akan datang ke alamat Anda sesuai jadwal."
                : "Tautan meeting akan muncul di sini sebelum kelas dimulai."}
            </p>
          )}
        {p.status === "ditolak" && (
          <Link
            href={`/jadwal?mapel=${mapel.id}`}
            className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
          >
            Cari jadwal {mapel.nama} lain
          </Link>
        )}
        <span className="text-sm text-muted-foreground">
          Didaftarkan {waktuKirim.format(new Date(p.dibuatPada))}
        </span>
      </div>
    </article>
  );
}

const jamWib = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

// Tombol masuk ruang kelas Belajar Yuk (platform ruang_kelas). Ruang terbuka 15 menit
// sebelum jadwal; sebelum itu tombolnya diganti keterangan jam buka. Izin masuk tetap
// diperiksa server saat ruang dibuka.
function MasukRuang({
  kelasId,
  mulaiPada,
  durasiMenit,
  sekarang,
}: {
  kelasId: string;
  mulaiPada: string;
  durasiMenit: number;
  sekarang?: number;
}) {
  const { bukaPada, selesaiPada } = jendelaKelas(mulaiPada, durasiMenit);
  if (sekarang !== undefined && sekarang >= selesaiPada) return null;
  if (sekarang !== undefined && sekarang < bukaPada) {
    return (
      <p className="text-sm text-muted-foreground">
        Kelas berlangsung di ruang kelas Belajar Yuk. Tombol masuk muncul di
        sini mulai pukul {jamWib.format(bukaPada)} WIB pada hari kelas.
      </p>
    );
  }
  return (
    <Link
      href={alamatRuangKelas(kelasId)}
      className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90"
    >
      Masuk ruang kelas
    </Link>
  );
}
