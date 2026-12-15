"use client";

import { useState } from "react";
import { kelasInput } from "@/components/panel-admin/isian";

// Isian password dengan tombol Tampilkan/Sembunyikan (membantu mengetik di HP).
// Semua props diteruskan ke <input>, termasuk ref dari react-hook-form.
export function InputPassword(
  props: Omit<React.ComponentProps<"input">, "type" | "className">,
) {
  const [lihat, setLihat] = useState(false);
  return (
    <div className="relative">
      <input
        {...props}
        type={lihat ? "text" : "password"}
        spellCheck={false}
        autoCapitalize="none"
        className={`${kelasInput} pr-28`}
      />
      <button
        type="button"
        onClick={() => setLihat((v) => !v)}
        aria-pressed={lihat}
        className="absolute inset-y-0 right-0 inline-flex min-w-11 items-center rounded-r-lg px-3 text-sm font-medium text-primary hover:bg-muted"
      >
        {lihat ? "Sembunyikan" : "Tampilkan"}
        <span className="sr-only"> password</span>
      </button>
    </div>
  );
}
