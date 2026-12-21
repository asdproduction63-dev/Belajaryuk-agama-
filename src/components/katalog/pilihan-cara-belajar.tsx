"use client";

import { pilihanMode, type FilterMode } from "@/lib/filter-katalog";
import { cn } from "@/lib/utils";

// gelap: dipasang di atas pita navy kepala halaman; pilihan aktif memakai emas, sama dengan
// penanda menu aktif di header.
export function PilihanCaraBelajar({
  nilai,
  onUbah,
  gelap = false,
}: {
  nilai: FilterMode;
  onUbah: (nilai: FilterMode) => void;
  gelap?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Cara belajar"
      className={cn(
        "flex rounded-xl p-1",
        gelap ? "bg-white/10 ring-1 ring-white/15" : "border bg-card",
      )}
    >
      {pilihanMode.map((p) => (
        <button
          key={p.value}
          type="button"
          role="radio"
          aria-checked={nilai === p.value}
          onClick={() => onUbah(p.value)}
          className={cn(
            "min-h-11 flex-1 rounded-lg px-2 py-1 text-sm leading-tight font-semibold sm:px-4 sm:whitespace-nowrap focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            gelap
              ? nilai === p.value
                ? "bg-accent text-accent-foreground"
                : "text-header-foreground/85 hover:bg-white/10 hover:text-header-foreground"
              : nilai === p.value
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
