"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

// Hasil tambah ustad/murid: password sementara akun baru, ditampilkan sekali saja.
export function KartuAkunBaru({
  judul,
  nama,
  email,
  passwordSementara,
  kembaliKe,
  labelKembali,
  labelTambahLagi,
  onTambahLagi,
}: {
  judul: string;
  nama: string;
  email: string;
  passwordSementara: string;
  kembaliKe: string;
  labelKembali: string;
  labelTambahLagi: string;
  onTambahLagi: () => void;
}) {
  const [tersalin, setTersalin] = useState<"" | "ya" | "gagal">("");
  const judulRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    judulRef.current?.focus();
  }, []);

  const salin = async () => {
    try {
      await navigator.clipboard.writeText(passwordSementara);
      setTersalin("ya");
    } catch {
      setTersalin("gagal");
    }
  };

  return (
    <div className="mt-8 rounded-xl border border-primary/40 bg-secondary p-6">
      <h2
        ref={judulRef}
        tabIndex={-1}
        className="text-2xl font-semibold text-primary focus:outline-none"
      >
        {judul}
      </h2>
      <p className="mt-2 text-lg">
        Akun masuk untuk <strong>{nama}</strong> dibuat dengan email{" "}
        <strong className="break-all">{email}</strong>.
      </p>

      <div className="mt-5 rounded-lg border bg-card p-4">
        <p className="font-medium">Password sementara</p>
        <p
          className="mt-2 font-mono text-2xl font-semibold tracking-wider break-all select-all"
          translate="no"
        >
          {passwordSementara}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={salin}
            className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
          >
            Salin password
          </button>
          <p role="status" className="text-sm text-muted-foreground">
            {tersalin === "ya"
              ? "Password tersalin."
              : tersalin === "gagal"
                ? "Tidak bisa menyalin otomatis. Pilih teksnya lalu salin manual."
                : ""}
          </p>
        </div>
      </div>

      <p className="mt-4 font-medium">
        Password ini hanya ditampilkan sekali. Catat atau salin sekarang, lalu
        berikan langsung ke {nama}.
      </p>
      <p className="mt-1 text-muted-foreground">
        Saat pertama kali masuk, {nama} wajib mengganti password ini dengan
        password sendiri.
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <Link
          href={kembaliKe}
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90"
        >
          {labelKembali}
        </Link>
        <button
          type="button"
          onClick={onTambahLagi}
          className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
        >
          {labelTambahLagi}
        </button>
      </div>
    </div>
  );
}
