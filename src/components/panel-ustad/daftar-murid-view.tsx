"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { LabelStatus } from "@/components/pendaftaran/label-status";
import { formatJadwal } from "@/lib/format";
import { labelModeKelas } from "@/lib/mock/katalog";
import type { PendaftaranMasuk } from "@/lib/mock/panel-ustad";
import type { KelasDenganMurid } from "@/lib/panel-ustad";
import { cn } from "@/lib/utils";

type FilterStatus = "semua" | PendaftaranMasuk["status"];

const pilihanStatus: { nilai: FilterStatus; label: string }[] = [
  { nilai: "semua", label: "Semua" },
  { nilai: "disetujui", label: "Disetujui" },
  { nilai: "menunggu", label: "Menunggu" },
  { nilai: "ditolak", label: "Ditolak" },
];

const kelasInput =
  "h-11 w-full rounded-lg border border-input bg-card px-3 text-base focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none";

const tanggalDaftar = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

function bacaStatus(nilai: string | null): FilterStatus {
  return pilihanStatus.some((p) => p.nilai === nilai)
    ? (nilai as FilterStatus)
    : "semua";
}

export function DaftarMuridView({ data }: { data: KelasDenganMurid[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const idCari = useId();

  // Kelas & status disimpan di URL (?kelas=&status=) agar kartu jadwal bisa menautkan
  // langsung ke murid satu kelas. Kata pencarian (nama murid) sengaja tidak masuk URL.
  const [kelasId, setKelasId] = useState(() => {
    const id = searchParams.get("kelas");
    return id && data.some((d) => d.kelas.id === id) ? id : "";
  });
  const [status, setStatus] = useState<FilterStatus>(() =>
    bacaStatus(searchParams.get("status")),
  );
  const [cari, setCari] = useState("");

  useEffect(() => {
    const params = new URLSearchParams();
    if (kelasId) params.set("kelas", kelasId);
    if (status !== "semua") params.set("status", status);
    const query = params.toString();
    if (query !== window.location.search.replace(/^\?/, "")) {
      router.replace(query ? `${pathname}?${query}` : pathname, {
        scroll: false,
      });
    }
  }, [kelasId, status, pathname, router]);

  const kata = cari.trim().toLocaleLowerCase("id-ID");
  const cocok = (p: PendaftaranMasuk) =>
    (status === "semua" || p.status === status) &&
    (!kata ||
      p.murid.nama.toLocaleLowerCase("id-ID").includes(kata) ||
      p.murid.wilayah.toLocaleLowerCase("id-ID").includes(kata));

  const kelompok = data
    .filter((d) => !kelasId || d.kelas.id === kelasId)
    .map((d) => ({ ...d, tampil: d.pendaftaran.filter(cocok) }))
    // Tanpa filter kelas, kelas yang tidak punya murid cocok disembunyikan.
    .filter((d) => kelasId || d.tampil.length > 0);
  const jumlahTampil = kelompok.reduce((n, d) => n + d.tampil.length, 0);
  const adaFilter = kelasId !== "" || status !== "semua" || kata !== "";

  const hapusFilter = () => {
    setKelasId("");
    setStatus("semua");
    setCari("");
  };

  return (
    <div className="mt-8">
      <div className="space-y-4 rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row">
          <label className="flex flex-col gap-1.5 sm:flex-1">
            <span className="font-medium">Kelas</span>
            <select
              value={kelasId}
              onChange={(e) => setKelasId(e.target.value)}
              className={kelasInput}
            >
              <option value="">Semua kelas ({data.length})</option>
              {data.map((d) => (
                <option key={d.kelas.id} value={d.kelas.id}>
                  {d.kelas.judul}
                  {d.kelas.selesai ? " (selesai)" : ""}
                </option>
              ))}
            </select>
          </label>
          <div className="flex flex-col gap-1.5 sm:flex-1">
            <label htmlFor={idCari} className="font-medium">
              Cari nama atau wilayah
            </label>
            <input
              id={idCari}
              type="search"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder="Contoh: Depok"
              className={kelasInput}
            />
          </div>
        </div>
        <fieldset>
          <legend className="font-medium">Status pendaftaran</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {pilihanStatus.map((p) => (
              <button
                key={p.nilai}
                type="button"
                aria-pressed={status === p.nilai}
                onClick={() => setStatus(p.nilai)}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-lg border px-4 font-medium",
                  status === p.nilai
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card hover:border-primary hover:text-primary",
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div
        className="mt-4 flex flex-wrap items-center justify-between gap-2"
        aria-live="polite"
      >
        <p className="text-muted-foreground">
          {jumlahTampil > 0
            ? `${jumlahTampil} murid ditampilkan`
            : "Tidak ada murid yang cocok"}
        </p>
        {adaFilter && (
          <button
            type="button"
            onClick={hapusFilter}
            className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4"
          >
            Hapus semua filter
          </button>
        )}
      </div>

      {kelompok.length === 0 ? (
        <p className="mt-4 rounded-xl border border-dashed p-5 text-muted-foreground">
          {data.length === 0
            ? "Anda belum punya kelas. Murid akan tampil di sini setelah admin membuat kelas untuk Anda dan murid mendaftar."
            : "Tidak ada murid dengan filter ini. Coba status lain atau hapus kata pencarian."}
        </p>
      ) : (
        <div className="mt-4 space-y-8">
          {kelompok.map((d) => (
            <KelompokKelas key={d.kelas.id} {...d} />
          ))}
        </div>
      )}
    </div>
  );
}

function KelompokKelas({
  kelas,
  mapel,
  pendaftaran,
  tampil,
}: KelasDenganMurid & { tampil: PendaftaranMasuk[] }) {
  const hitung = (s: PendaftaranMasuk["status"]) =>
    pendaftaran.filter((p) => p.status === s).length;
  const disetujui = hitung("disetujui");

  return (
    <section aria-labelledby={`kelas-${kelas.id}`}>
      <h2
        id={`kelas-${kelas.id}`}
        className="font-heading text-xl font-semibold"
      >
        {kelas.judul}
      </h2>
      <p className="text-sm text-muted-foreground">
        {mapel.nama} · {labelModeKelas[kelas.mode]} ·{" "}
        {kelas.selesai ? "Selesai, " : ""}
        {formatJadwal(kelas.mulaiPada)}
      </p>
      <p className="mt-1 text-sm">
        <span className="font-medium">
          {disetujui} dari {kelas.kapasitas} kursi terisi
        </span>
        <span className="text-muted-foreground">
          {" "}
          · {hitung("menunggu")} menunggu · {hitung("ditolak")} ditolak
        </span>
      </p>

      {tampil.length === 0 ? (
        <p className="mt-3 rounded-xl border border-dashed p-4 text-muted-foreground">
          {pendaftaran.length === 0
            ? "Belum ada murid yang mendaftar ke kelas ini."
            : "Tidak ada murid di kelas ini yang cocok dengan filter."}
        </p>
      ) : (
        <ul className="mt-3 divide-y rounded-xl border bg-card">
          {tampil.map((p) => (
            <li key={p.id} className="px-4 py-3 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <p className="font-semibold">{p.murid.nama}</p>
                <LabelStatus status={p.status} />
              </div>
              <p className="text-sm text-muted-foreground">
                {p.murid.wilayah} · Mendaftar{" "}
                {tanggalDaftar.format(new Date(p.dibuatPada))}
              </p>
              {p.catatan && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Catatan murid:{" "}
                  <span className="text-foreground">{p.catatan}</span>
                </p>
              )}
              {p.alasanDitolak && (
                <p className="mt-1 text-sm text-muted-foreground">
                  Alasan ditolak:{" "}
                  <span className="text-foreground">{p.alasanDitolak}</span>
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
