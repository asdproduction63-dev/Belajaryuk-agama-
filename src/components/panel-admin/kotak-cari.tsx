"use client";

import { useId } from "react";

// Kotak pencarian untuk daftar di Panel Admin.
export function KotakCari({
  label,
  contoh,
  nilai,
  onUbah,
}: {
  label: string;
  contoh: string;
  nilai: string;
  onUbah: (v: string) => void;
}) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5 sm:flex-1">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        id={id}
        type="search"
        value={nilai}
        onChange={(e) => onUbah(e.target.value)}
        placeholder={contoh}
        className="h-11 w-full rounded-lg border border-input bg-card px-3 text-base focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      />
    </div>
  );
}

export const cocokTeks = (kata: string, ...teks: string[]) => {
  const k = kata.trim().toLocaleLowerCase("id-ID");
  return !k || teks.some((t) => t.toLocaleLowerCase("id-ID").includes(k));
};
