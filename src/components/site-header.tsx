import { Suspense } from "react";
import { LogoSitus, NavUtama, NavUtamaStatis } from "@/components/nav-utama";
import { akunSaatIni } from "@/lib/akun";

// Kerangka header (nama situs) ikut static shell; menu yang bergantung pada akun dibaca dari
// sesi di dalam <Suspense>. Selama sesi dibaca, menu umum tampil tanpa tombol akun.
export function SiteHeader() {
  return (
    <header className="bg-header text-header-foreground">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-3 px-4 pt-3 lg:h-[4.5rem] lg:flex-nowrap lg:px-6 lg:pt-0">
        <Suspense
          fallback={
            <>
              <LogoSitus akun={undefined} />
              <NavUtamaStatis />
            </>
          }
        >
          <NavDenganAkun />
        </Suspense>
      </div>
    </header>
  );
}

async function NavDenganAkun() {
  const akun = await akunSaatIni();
  return (
    <>
      <LogoSitus akun={akun} />
      <NavUtama akun={akun} />
    </>
  );
}
