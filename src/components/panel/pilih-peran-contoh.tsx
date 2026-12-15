"use client";

import { useRouter } from "next/navigation";
import { useId, useSyncExternalStore } from "react";
import {
  COOKIE_PERAN_CONTOH,
  peranContoh,
  type PeranContoh,
} from "@/lib/peran-contoh";

function bacaCookie(): PeranContoh | "" {
  const nilai = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${COOKIE_PERAN_CONTOH}=`))
    ?.split("=")[1];
  return nilai && nilai in peranContoh ? (nilai as PeranContoh) : "";
}

// Cookie tidak punya event perubahan; komponen ini sendiri yang memberi tahu setelah menulis.
const pendengar = new Set<() => void>();
const langganan = (cb: () => void) => {
  pendengar.add(cb);
  return () => pendengar.delete(cb);
};

// Alat uji selama login belum ada: melihat panel sebagai peran lain untuk mencoba tampilan
// saat akses ditolak. Tanpa pilihan, panel memakai peran pemiliknya (bawaan). Cookie berlaku
// untuk kedua panel. Hapus bersama src/lib/peran-contoh.ts saat auth dipasang.
export function PilihPeranContoh({ bawaan }: { bawaan: PeranContoh }) {
  const router = useRouter();
  const id = useId();
  const peran = useSyncExternalStore(langganan, bacaCookie, () => null);

  const ganti = (nilai: PeranContoh) => {
    document.cookie = `${COOKIE_PERAN_CONTOH}=${nilai}; path=/; max-age=86400; samesite=lax`;
    pendengar.forEach((cb) => cb());
    router.refresh();
  };

  return (
    <div className="border-t bg-muted/60">
      <div className="mx-auto flex max-w-4xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:px-6">
        <label htmlFor={id} className="text-sm text-muted-foreground">
          Alat uji tampilan contoh. Lihat panel sebagai:
        </label>
        <select
          id={id}
          value={peran || bawaan}
          disabled={peran === null}
          onChange={(e) => ganti(e.target.value as PeranContoh)}
          className="h-11 rounded-lg border border-input bg-card px-3 text-base focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          {Object.entries(peranContoh).map(([nilai, label]) => (
            <option key={nilai} value={nilai}>
              {label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
