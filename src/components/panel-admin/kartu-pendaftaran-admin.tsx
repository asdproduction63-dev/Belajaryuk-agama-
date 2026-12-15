"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import type { PendaftaranMasukAdmin } from "@/lib/data/keputusan-pendaftaran";
import { formatJadwal, formatRupiah } from "@/lib/format";
import { labelModeKelas } from "@/lib/mock/katalog";
import { cn } from "@/lib/utils";

const labelStatus = {
  menunggu: "Menunggu keputusan",
  disetujui: "Disetujui",
  ditolak: "Ditolak",
} as const;

const gayaStatus = {
  menunggu: "border-accent bg-accent/30 text-foreground",
  disetujui: "border-primary/40 bg-secondary text-primary",
  ditolak: "border-border bg-muted text-muted-foreground",
} as const;

const tanggal = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

type Aksi =
  | { aksi: "setujui" }
  | { aksi: "tolak"; alasan: string }
  | { aksi: "batalkan" };

// Satu pendaftaran di Panel Admin dengan aksi setujui / tolak / batalkan keputusan.
export function KartuPendaftaranAdmin({
  data,
}: {
  data: PendaftaranMasukAdmin;
}) {
  const router = useRouter();
  const idAlasan = useId();
  const [menolak, setMenolak] = useState(false);
  const [alasan, setAlasan] = useState("");
  const [mengirim, setMengirim] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const status = data.status as keyof typeof labelStatus;
  const keRumah = data.kelas.mode === "privat_offline";
  const total = data.tarifKelas + (data.transport?.biaya ?? 0);
  const sisaKursi = data.kelas.kapasitas - data.kelas.disetujui;

  async function kirim(isi: Aksi) {
    setGalat(null);
    setMengirim(true);
    try {
      const res = await fetch(`/api/admin/pendaftaran/${data.id}/keputusan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isi),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok) {
        setGalat(
          res.status === 401 || res.status === 403
            ? "Masuk dengan akun admin untuk menyimpan keputusan."
            : (json?.error?.rincian?.alasan?.[0] ??
                json?.error?.pesan ??
                "Keputusan belum tersimpan. Coba lagi."),
        );
        return;
      }
      setMenolak(false);
      setAlasan("");
      router.refresh();
    } catch {
      setGalat("Tidak terhubung ke server. Periksa koneksi lalu coba lagi.");
    } finally {
      setMengirim(false);
    }
  }

  return (
    <article className="rounded-xl border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">{data.murid.nama}</h2>
          <p className="text-muted-foreground">
            {data.murid.wilayah || "Wilayah belum diisi"}
          </p>
        </div>
        <span
          className={cn(
            "rounded-md border px-2 py-0.5 text-sm font-medium",
            gayaStatus[status],
          )}
        >
          {labelStatus[status]}
        </span>
      </div>

      <dl className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-[auto_1fr]">
        <dt className="text-muted-foreground">Kelas</dt>
        <dd className="font-medium">
          {data.kelas.judul}
          <span className="font-normal text-muted-foreground">
            {" "}
            · {data.mapel.nama} · {labelModeKelas[data.kelas.mode]}
          </span>
        </dd>
        <dt className="text-muted-foreground">Ustad</dt>
        <dd>{data.ustad.nama}</dd>
        <dt className="text-muted-foreground">Jadwal</dt>
        <dd>{formatJadwal(data.kelas.mulaiPada)}</dd>
        <dt className="text-muted-foreground">Kursi</dt>
        <dd>
          {data.kelas.disetujui} dari {data.kelas.kapasitas} sudah disetujui
        </dd>
        <dt className="text-muted-foreground">Mendaftar</dt>
        <dd>{tanggal.format(new Date(data.dibuatPada))} WIB</dd>
      </dl>

      <div className="mt-3 rounded-lg bg-muted/60 p-3">
        <p className="font-medium">Biaya per pertemuan</p>
        <ul className="mt-1 space-y-0.5 text-sm">
          <li>Tarif kelas: {formatRupiah(data.tarifKelas)}</li>
          {keRumah &&
            (data.transport ? (
              <li>
                Transport: {data.transport.jarakKm.toLocaleString("id-ID")} km ×{" "}
                {formatRupiah(data.transport.tarifPerKm)}/km ={" "}
                {formatRupiah(data.transport.biaya)}
              </li>
            ) : (
              <li className="text-destructive">
                Biaya transport belum dihitung: titik rumah murid atau ustad
                belum ada.
              </li>
            ))}
          <li className="font-semibold">Total: {formatRupiah(total)}</li>
        </ul>
      </div>

      {data.catatan && (
        <p className="mt-3">
          <span className="text-muted-foreground">Catatan murid: </span>
          {data.catatan}
        </p>
      )}
      {data.status === "ditolak" && data.alasanDitolak && (
        <p className="mt-3">
          <span className="text-muted-foreground">Alasan ditolak: </span>
          {data.alasanDitolak}
        </p>
      )}

      {data.status === "menunggu" && !menolak && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => kirim({ aksi: "setujui" })}
            disabled={mengirim || sisaKursi <= 0}
            className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
          >
            {mengirim ? "Menyimpan…" : "Setujui"}
          </button>
          <button
            type="button"
            onClick={() => setMenolak(true)}
            disabled={mengirim}
            className="inline-flex min-h-11 items-center rounded-lg border px-5 font-medium hover:bg-muted disabled:opacity-60"
          >
            Tolak
          </button>
          {sisaKursi <= 0 && (
            <p className="basis-full text-sm text-muted-foreground">
              Kursi sudah penuh. Tambah kapasitas di halaman Kelas untuk
              menyetujui.
            </p>
          )}
        </div>
      )}

      {data.status === "menunggu" && menolak && (
        <form
          className="mt-4 space-y-2"
          onSubmit={(e) => {
            e.preventDefault();
            kirim({ aksi: "tolak", alasan });
          }}
        >
          <label htmlFor={idAlasan} className="font-medium">
            Alasan penolakan (dibaca murid)
          </label>
          <Textarea
            id={idAlasan}
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            maxLength={300}
            rows={3}
            placeholder="Mis. kursi sudah penuh, silakan pilih jadwal lain."
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={mengirim}
              className="inline-flex min-h-11 items-center rounded-lg bg-destructive px-5 font-semibold text-white hover:bg-destructive/90 disabled:opacity-60"
            >
              {mengirim ? "Menyimpan…" : "Tolak pendaftaran"}
            </button>
            <button
              type="button"
              onClick={() => {
                setMenolak(false);
                setGalat(null);
              }}
              className="inline-flex min-h-11 items-center rounded-lg px-5 font-medium hover:bg-muted"
            >
              Batal
            </button>
          </div>
        </form>
      )}

      {data.status !== "menunggu" && (
        <div className="mt-4">
          <button
            type="button"
            onClick={() => kirim({ aksi: "batalkan" })}
            disabled={mengirim}
            className="inline-flex min-h-11 items-center rounded-lg border px-4 text-sm font-medium hover:bg-muted disabled:opacity-60"
          >
            {mengirim ? "Menyimpan…" : "Kembalikan ke menunggu"}
          </button>
        </div>
      )}

      <p role="alert" className="mt-2 text-destructive empty:hidden">
        {galat}
      </p>
    </article>
  );
}
