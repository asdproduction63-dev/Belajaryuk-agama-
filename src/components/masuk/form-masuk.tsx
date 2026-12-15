"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { InputPassword } from "@/components/akun/input-password";
import { Isian, kelasInput } from "@/components/panel-admin/isian";
import { authClient } from "@/lib/auth-client";
import { tujuanSetelahMasuk } from "@/lib/tujuan-masuk";

type Galat = { email?: string; password?: string; umum?: string };

const POLA_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ke: halaman asal (dari ?ke=), dibuka lagi setelah masuk bila cocok dengan peran akun.
export function FormMasuk({ ke }: { ke: string | null }) {
  const router = useRouter();
  const [galat, setGalat] = useState<Galat>({});
  const [mengirim, setMengirim] = useState(false);
  const refEmail = useRef<HTMLInputElement>(null);
  const refPassword = useRef<HTMLInputElement>(null);

  async function kirim(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const baru: Galat = {};
    if (!email) baru.email = "Isi email Anda.";
    else if (!POLA_EMAIL.test(email))
      baru.email = "Format email belum benar, mis. nama@gmail.com.";
    if (!password) baru.password = "Isi password Anda.";
    if (baru.email || baru.password) {
      setGalat(baru);
      (baru.email ? refEmail : refPassword).current?.focus();
      return;
    }
    setGalat({});
    setMengirim(true);
    const { data: hasil, error } = await authClient.signIn.email({
      email,
      password,
    });
    if (error || !hasil) {
      setMengirim(false);
      if (error?.status === 429) {
        setGalat({
          umum: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
        });
      } else if (error?.code === "AKUN_NONAKTIF") {
        setGalat({
          umum: "Akun Anda sedang dinonaktifkan admin. Hubungi admin lembaga untuk mengaktifkannya kembali.",
        });
      } else if (error?.status !== 401) {
        // Bukan soal email/password (mis. server atau jaringan bermasalah): jangan suruh
        // pengguna memeriksa password yang sebenarnya benar.
        setGalat({
          umum: "Belum bisa masuk karena gangguan di server. Coba lagi beberapa saat lagi.",
        });
      } else {
        // Tidak menyebut mana yang salah, supaya keberadaan email tidak bisa ditebak.
        setGalat({
          umum: "Email atau password salah. Periksa lagi lalu coba sekali lagi.",
        });
        refPassword.current?.select();
      }
      return;
    }
    const user = hasil.user as { role?: string; wajibGantiPassword?: boolean };
    // Admin bawaan dan akun buatan admin harus mengganti password awal lebih dulu.
    router.replace(
      user.wajibGantiPassword
        ? "/akun/ganti-password"
        : tujuanSetelahMasuk(user.role, ke),
    );
    router.refresh();
  }

  // method post: bila dikirim sebelum JavaScript siap, password tidak ikut ke URL.
  return (
    <form
      method="post"
      onSubmit={kirim}
      noValidate
      className="mt-6 flex flex-col gap-5"
    >
      <Isian label="Email" galat={galat.email}>
        {(p) => (
          <input
            {...p}
            ref={refEmail}
            name="email"
            type="email"
            autoComplete="username"
            inputMode="email"
            spellCheck={false}
            autoCapitalize="none"
            className={kelasInput}
            aria-invalid={p["aria-invalid"] ?? (galat.umum ? true : undefined)}
          />
        )}
      </Isian>
      <Isian label="Password" galat={galat.password}>
        {(p) => (
          <InputPassword
            {...p}
            ref={refPassword}
            name="password"
            autoComplete="current-password"
            aria-invalid={p["aria-invalid"] ?? (galat.umum ? true : undefined)}
          />
        )}
      </Isian>
      <p role="alert" className="min-h-6 text-destructive">
        {galat.umum}
      </p>
      <button
        type="submit"
        disabled={mengirim}
        className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
      >
        {mengirim ? "Memeriksa…" : "Masuk"}
      </button>
    </form>
  );
}
