"use client";

import { pilihanMode, type FilterMode } from "@/lib/filter-katalog";
import { cn } from "@/lib/utils";

export function PilihanCaraBelajar({
  nilai,
  onUbah,
}: {
  nilai: FilterMode;
  onUbah: (nilai: FilterMode) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Cara belajar"
      className="flex rounded-lg border bg-card p-1"
    >
      {pilihanMode.map((p) => (
        <button
          key={p.value}
          type="button"
          role="radio"
          aria-checked={nilai === p.value}
          onClick={() => onUbah(p.value)}
          className={cn(
            "min-h-10 flex-1 rounded-md px-2 py-1 text-sm leading-tight font-medium sm:px-3 sm:whitespace-nowrap transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
            nilai === p.value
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
