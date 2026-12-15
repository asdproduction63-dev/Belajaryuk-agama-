"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { PenandaRumah } from "@/components/peta/penanda-rumah";
import { Textarea } from "@/components/ui/textarea";
import type { Titik } from "@/lib/transport";

type Status =
  | { jenis: "diam" }
  | { jenis: "menyimpan" }
  | { jenis: "tersimpan" }
  | { jenis: "gagal"; pesan: string };

// Murid menandai titik rumah dan menulis alamatnya sendiri, disimpan lewat
// PUT /api/murid/lokasi-rumah. Biaya pendaftaran yang sudah dikirim tidak berubah.
export function FormLokasiRumah({
  awal,
}: {
  awal: { alamat: string; lokasi: Titik | null };
}) {
  const router = useRouter();
  const idAlamat = useId();
  const [alamat, setAlamat] = useState(awal.alamat);
  const [lokasi, setLokasi] = useState<Titik | null>(awal.lokasi);
  const [status, setStatus] = useState<Status>({ jenis: "diam" });

  const ubah = () => {
    if (status.jenis !== "menyimpan") setStatus({ jenis: "diam" });
  };

  async function simpan(e: React.FormEvent) {
    e.preventDefault();
    setStatus({ jenis: "menyimpan" });
    try {
      const r = await fetch("/api/murid/lokasi-rumah", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alamat, lokasi }),
      });
      if (!r.ok) {
        const isi = await r.json().catch(() => null);
        setStatus({
          jenis: "gagal",
          pesan: isi?.error?.pesan ?? "Lokasi belum tersimpan. Coba lagi.",
        });
        return;
      }
      setStatus({ jenis: "tersimpan" });
      router.refresh();
    } catch {
      setStatus({
        jenis: "gagal",
        pesan:
          "Tidak tersambung ke server. Periksa koneksi internet lalu coba lagi.",
      });
    }
  }

  return (
    <form onSubmit={simpan} noValidate className="mt-8 space-y-6">
      <div className="space-y-2">
        <label htmlFor={idAlamat} className="block font-medium">
          Alamat rumah
        </label>
        <p id={`${idAlamat}-bantu`} className="text-sm text-muted-foreground">
          Tulis alamat lengkap agar ustad bisa menemukan rumah Anda setelah
          pendaftaran disetujui.
        </p>
        <Textarea
          id={idAlamat}
          value={alamat}
          onChange={(e) => {
            setAlamat(e.target.value);
            ubah();
          }}
          rows={3}
          maxLength={500}
          aria-describedby={`${idAlamat}-bantu`}
          className="text-base md:text-base"
        />
      </div>

      <div className="space-y-2">
        <p className="font-medium">Titik rumah di peta</p>
        <PenandaRumah
          nilai={lokasi}
          onUbah={(t) => {
            setLokasi(t);
            ubah();
          }}
        />
      </div>

      {status.jenis === "gagal" && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
        >
          {status.pesan}
        </p>
      )}
      {status.jenis === "tersimpan" && (
        <p role="status" className="rounded-lg bg-secondary px-3 py-2 text-sm">
          Lokasi rumah tersimpan. Biaya transport kelas di rumah berikutnya
          dihitung dari titik ini; pendaftaran yang sudah dikirim tidak berubah.
        </p>
      )}

      <button
        type="submit"
        disabled={status.jenis === "menyimpan"}
        className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {status.jenis === "menyimpan" ? "Menyimpan…" : "Simpan lokasi rumah"}
      </button>
    </form>
  );
}
