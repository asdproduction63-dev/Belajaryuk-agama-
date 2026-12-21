"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/utils";

export type MenuPanel = { href: string; label: string; pendek?: string };

// Navigasi antarhalaman panel (ustad/admin), di bawah header situs. "pendek" dipakai di HP
// agar semua menu muat satu baris selebar 320px. Di HP tetap satu baris; bila
// menu bertambah dan tidak muat, baris ini bisa digeser ke samping.
type Props = { label: string; menu: MenuPanel[] };

// Alamat halaman dibaca di browser; di rute dinamis (mis. /panel-admin/ustad/[id]/ubah)
// alamat itu belum ada saat prerender, jadi sementara tampil menu tanpa penanda aktif.
export function NavPanel(props: Props) {
  return (
    <Suspense fallback={<DaftarMenu {...props} pathname={null} />}>
      <NavDenganAlamat {...props} />
    </Suspense>
  );
}

function NavDenganAlamat(props: Props) {
  return <DaftarMenu {...props} pathname={usePathname()} />;
}

function DaftarMenu({
  label,
  menu,
  pathname,
}: Props & { pathname: string | null }) {
  return (
    <nav
      aria-label={label}
      className="border-t border-white/10 bg-header text-header-foreground"
    >
      {/* Membungkus ke baris kedua di layar sempit, agar tidak ada menu yang tersembunyi. */}
      <ul className="mx-auto flex max-w-4xl flex-wrap px-1.5 sm:gap-x-1 sm:px-3">
        {menu.map((m) => {
          // Menu pertama = halaman utama panel, hanya aktif bila persis; menu lain juga aktif
          // di halaman turunannya (mis. /panel-admin/kelas/baru).
          const aktif =
            pathname === m.href ||
            (m.href !== menu[0]?.href &&
              pathname?.startsWith(`${m.href}/`) === true);
          return (
            <li key={m.href}>
              <Link
                href={m.href}
                aria-current={aktif ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center border-b-[3px] border-transparent px-2.5 font-medium whitespace-nowrap text-header-foreground/80 hover:border-white/30 hover:text-header-foreground sm:px-3",
                  aktif && "border-accent text-header-foreground",
                )}
              >
                {m.pendek ? (
                  <>
                    <span className="sm:hidden">{m.pendek}</span>
                    <span className="hidden sm:inline">{m.label}</span>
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
  );
}
