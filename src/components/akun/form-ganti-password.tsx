"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { InputPassword } from "@/components/akun/input-password";
import { Isian } from "@/components/panel-admin/isian";
import {
  MIN_PASSWORD,
  skemaGantiPassword,
  type IsianGantiPassword,
} from "@/lib/validasi/akun";

type Galat = { pesan: string; masuk?: boolean };

// batalKe: tujuan tombol Batal, hanya untuk ganti password sukarela (bukan password awal).
export function FormGantiPassword({ batalKe }: { batalKe?: string }) {
  const router = useRouter();
  const [galat, setGalat] = useState<Galat | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<IsianGantiPassword>({
    resolver: zodResolver(skemaGantiPassword),
    defaultValues: { passwordLama: "", passwordBaru: "", ulangiPassword: "" },
  });

  async function kirim(isian: IsianGantiPassword) {
    setGalat(null);
    const res = await fetch("/api/akun/ganti-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(isian),
    });
    const json = await res.json().catch(() => null);
    if (res.ok) {
      router.replace(json?.data?.beranda ?? "/");
      router.refresh();
      return;
    }
    const kode = json?.error?.kode;
    if (kode === "password_lama_salah") {
      setError(
        "passwordLama",
        { message: "Password yang sekarang tidak cocok." },
        { shouldFocus: true },
      );
      return;
    }
    if (kode === "belum_masuk") {
      setGalat({
        pesan: "Sesi Anda sudah berakhir. Masuk lagi, lalu ganti password.",
        masuk: true,
      });
      return;
    }
    setGalat({
      pesan:
        json?.error?.pesan ??
        "Password belum bisa diganti. Coba lagi sebentar lagi.",
    });
  }

  // method post: bila dikirim sebelum JavaScript siap, password tidak ikut ke URL.
  return (
    <form
      method="post"
      onSubmit={handleSubmit(kirim)}
      noValidate
      className="mt-6 flex flex-col gap-5"
    >
      <Isian label="Password sekarang" galat={errors.passwordLama?.message}>
        {(p) => (
          <InputPassword
            {...p}
            {...register("passwordLama")}
            autoComplete="current-password"
          />
        )}
      </Isian>
      <Isian
        label="Password baru"
        keterangan={`Minimal ${MIN_PASSWORD} karakter dan berbeda dari password sekarang.`}
        galat={errors.passwordBaru?.message}
      >
        {(p) => (
          <InputPassword
            {...p}
            {...register("passwordBaru")}
            autoComplete="new-password"
          />
        )}
      </Isian>
      <Isian
        label="Ketik ulang password baru"
        galat={errors.ulangiPassword?.message}
      >
        {(p) => (
          <InputPassword
            {...p}
            {...register("ulangiPassword")}
            autoComplete="new-password"
          />
        )}
      </Isian>
      <div role="alert" className="min-h-6 text-destructive">
        {galat?.pesan}{" "}
        {galat?.masuk && (
          <Link
            href="/masuk?ke=/akun/ganti-password"
            className="font-semibold underline underline-offset-4"
          >
            Masuk lagi
          </Link>
        )}
      </div>
      <button
        type="submit"
        disabled={isSubmitting}
        className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
      >
        {isSubmitting ? "Menyimpan…" : "Simpan password baru"}
      </button>
      {batalKe && (
        <Link
          href={batalKe}
          className="inline-flex min-h-11 items-center justify-center rounded-lg px-5 font-medium hover:bg-muted"
        >
          Batal
        </Link>
      )}
    </form>
  );
}
