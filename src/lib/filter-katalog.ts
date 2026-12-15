import type { ModeKelas, ModeMengajar } from "@/lib/tipe-katalog";

export type FilterMode = "semua" | "online" | "offline";

export const pilihanMode: { value: FilterMode; label: string }[] = [
  { value: "semua", label: "Semua cara" },
  { value: "online", label: "Online" },
  { value: "offline", label: "Datang ke rumah" },
];

export function bacaFilterMode(nilai: string | null): FilterMode {
  return nilai === "online" || nilai === "offline" ? nilai : "semua";
}

// Huruf kecil tanpa tanda diakritik, agar "Qur'an", "qur’an" dan "quran" sama-sama ketemu.
export function normalisasi(teks: string) {
  return teks
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’‘`]/g, "")
    .toLowerCase();
}

export function cocokModeMengajar(mode: ModeMengajar, filter: FilterMode) {
  if (filter === "semua") return true;
  return mode === "keduanya" || mode === filter;
}

export function cocokModeKelas(mode: ModeKelas, filter: FilterMode) {
  if (filter === "semua") return true;
  return filter === "offline"
    ? mode === "privat_offline"
    : mode !== "privat_offline";
}
