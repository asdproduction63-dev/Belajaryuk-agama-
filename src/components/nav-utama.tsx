"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import type { AkunRingkas } from "@/lib/akun";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";

type ItemMenu = { href: string; label: string; pendek?: string };

const menuUmum: ItemMenu[] = [
  { href: "/katalog", label: "Katalog" },
  { href: "/jadwal", label: "Jadwal Kelas", pendek: "Jadwal" },
  { href: "/peta-transport", label: "Biaya Transport", pendek: "Transport" },
];

// Satu tujuan utama per peran. Tamu tetap melihat Kelas Saya (tampilan contoh) sampai
// halaman itu memakai data akun.
const menuPeran: Record<AkunRingkas["peran"] | "tamu", ItemMenu> = {
  tamu: { href: "/kelas-saya", label: "Kelas Saya" },
  murid: { href: "/kelas-saya", label: "Kelas Saya" },
  ustad: { href: "/panel-ustad", label: "Panel Ustad", pendek: "Panel" },
  admin: { href: "/panel-admin", label: "Panel Admin" },
};

const labelPeran: Record<AkunRingkas["peran"], string> = {
  admin: "Admin",
  ustad: "Ustad",
  murid: "Murid",
};

const kelasTautan =
  "inline-flex min-h-11 items-center rounded-md px-1 text-[15px] font-medium whitespace-nowrap text-header-foreground/85 hover:bg-white/10 hover:text-header-foreground active:bg-white/15 sm:px-3 sm:text-base";

// Logo Belajar Yuk (versi latar gelap) di pita header navy. Untuk admin mengarah ke Panel
// Admin, untuk yang lain ke katalog.
export function LogoSitus({ akun }: { akun: AkunRingkas | null | undefined }) {
  return (
    <Link
      href={akun?.peran === "admin" ? "/panel-admin" : "/katalog"}
      className="-ml-1 inline-flex min-h-11 shrink-0 items-center rounded-md px-1"
    >
      <Image
        src="/brand/logo-gelap.png"
        alt="Belajar Yuk"
        width={720}
        height={172}
        priority
        className="h-9 w-auto sm:h-10"
      />
    </Link>
  );
}

// akun: undefined = sesi masih dibaca, null = belum masuk.
export function NavUtama({ akun }: { akun: AkunRingkas | null | undefined }) {
  return <IsiNavUtama akun={akun} pathname={usePathname() ?? ""} />;
}

// Untuk fallback Suspense: tanpa usePathname (alamat rute dinamis belum ada saat prerender),
// jadi tanpa penanda halaman aktif.
export function NavUtamaStatis() {
  return <IsiNavUtama akun={undefined} pathname="" />;
}

function IsiNavUtama({
  akun,
  pathname,
}: {
  akun: AkunRingkas | null | undefined;
  pathname: string;
}) {
  // Admin hanya mengelola, tidak membeli kelas: menu umum (katalog, jadwal, transport)
  // disembunyikan dan semua pengelolaan ada di menu Panel Admin.
  const menu =
    akun?.peran === "admin"
      ? [menuPeran.admin]
      : [...menuUmum, menuPeran[akun?.peran ?? "tamu"]];

  return (
    <>
      {/* Di HP: nama situs dan tombol akun di baris pertama, menu di baris kedua. */}
      <nav
        aria-label="Navigasi utama"
        className="order-last -mx-1 w-full lg:order-none lg:mx-0 lg:ml-auto lg:w-auto"
      >
        <ul className="flex flex-wrap lg:flex-nowrap lg:gap-1">
          {menu.map((m) => {
            const aktif =
              pathname === m.href || pathname.startsWith(`${m.href}/`);
            return (
              <li key={m.href}>
                <Link
                  href={m.href}
                  aria-current={aktif ? "page" : undefined}
                  className={cn(
                    kelasTautan,
                    aktif &&
                      "text-header-foreground underline decoration-accent decoration-[3px] underline-offset-8",
                  )}
                >
                  {m.pendek ? (
                    <>
                      <span className="md:hidden">{m.pendek}</span>
                      <span className="hidden md:inline">{m.label}</span>
                    </>
                  ) : (
                    m.label
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="flex items-center gap-1">
        <AreaAkun akun={akun} pathname={pathname} />
      </div>
    </>
  );
}

function AreaAkun({
  akun,
  pathname,
}: {
  akun: AkunRingkas | null | undefined;
  pathname: string;
}) {
  // Tempat tetap disediakan selama sesi dibaca agar header tidak bergeser.
  if (akun === undefined) {
    return <span aria-hidden className="inline-block min-h-11 w-20" />;
  }

  if (akun === null) {
    return (
      <Link
        href="/masuk"
        aria-current={pathname === "/masuk" ? "page" : undefined}
        className="inline-flex min-h-11 items-center rounded-lg bg-accent px-4 font-semibold text-accent-foreground hover:bg-accent/90 active:bg-accent/80"
      >
        Masuk
      </Link>
    );
  }

  return (
    <>
      {akun.wajibGantiPassword && (
        <Link
          href="/akun/ganti-password"
          className="inline-flex min-h-11 items-center rounded-md px-2 text-sm font-semibold text-accent underline underline-offset-4 hover:bg-white/10"
        >
          Ganti password
        </Link>
      )}
      <MenuAkun akun={akun} />
    </>
  );
}

// Tombol akun + panel kecil berisi siapa yang masuk dan tombol Keluar.
function MenuAkun({ akun }: { akun: AkunRingkas }) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [keluar, setKeluar] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const refTombol = useRef<HTMLButtonElement>(null);
  const refPanel = useRef<HTMLDivElement>(null);
  const idPanel = useId();

  useEffect(() => {
    if (!buka) return;
    function klikLuar(e: PointerEvent) {
      const t = e.target as Node;
      if (!refPanel.current?.contains(t) && !refTombol.current?.contains(t)) {
        setBuka(false);
      }
    }
    function tombol(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setBuka(false);
        refTombol.current?.focus();
      }
    }
    document.addEventListener("pointerdown", klikLuar);
    document.addEventListener("keydown", tombol);
    return () => {
      document.removeEventListener("pointerdown", klikLuar);
      document.removeEventListener("keydown", tombol);
    };
  }, [buka]);

  async function klikKeluar() {
    setGalat(null);
    setKeluar(true);
    const { error } = await authClient.signOut();
    if (error) {
      setKeluar(false);
      setGalat("Belum bisa keluar. Periksa koneksi lalu coba lagi.");
      return;
    }
    router.replace("/katalog");
    router.refresh();
  }

  return (
    <div className="relative">
      <button
        ref={refTombol}
        type="button"
        onClick={() => setBuka((v) => !v)}
        aria-expanded={buka}
        aria-controls={idPanel}
        className="inline-flex min-h-11 max-w-48 items-center gap-2 rounded-md px-2 font-medium hover:bg-white/10 active:bg-white/15 sm:px-3"
      >
        <span className="truncate">
          <span className="sm:hidden">Akun</span>
          <span className="hidden sm:inline">{akun.nama}</span>
        </span>
        <span aria-hidden className="text-xs text-header-foreground/70">
          {buka ? "▲" : "▼"}
        </span>
      </button>
      {buka && (
        <div
          ref={refPanel}
          id={idPanel}
          className="absolute right-0 z-50 mt-1 w-72 max-w-[calc(100vw-2rem)] rounded-lg border bg-card p-4 text-card-foreground shadow-md"
        >
          <p className="font-semibold break-words">{akun.nama}</p>
          <p className="text-sm break-all text-muted-foreground">
            {akun.email}
          </p>
          <p className="mt-2 text-sm">
            Masuk sebagai{" "}
            <span className="rounded bg-muted px-1.5 py-0.5 font-medium">
              {labelPeran[akun.peran]}
            </span>
          </p>
          <div className="mt-3 flex flex-col border-t pt-2">
            <Link
              href="/akun/ganti-password"
              onClick={() => setBuka(false)}
              className="inline-flex min-h-11 items-center rounded-md px-2 hover:bg-muted"
            >
              Ganti password
            </Link>
            <button
              type="button"
              onClick={klikKeluar}
              disabled={keluar}
              className="inline-flex min-h-11 items-center rounded-md px-2 text-left font-medium text-destructive hover:bg-muted disabled:opacity-60"
            >
              {keluar ? "Keluar…" : "Keluar"}
            </button>
            <p role="alert" className="text-sm text-destructive empty:hidden">
              {galat}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
