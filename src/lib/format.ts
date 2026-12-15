const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0,
});

export function formatRupiah(nilai: number) {
  return rupiah.format(nilai);
}

const jadwal = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export function formatJadwal(iso: string) {
  return `${jadwal.format(new Date(iso))} WIB`;
}

// Jadwal dengan jam selesai, mis. "Selasa, 5 Januari pukul 20.00–21.00 WIB".
export function formatRentangJadwal(iso: string, durasiMenit: number) {
  const selesai = new Date(Date.parse(iso) + durasiMenit * 60_000);
  return `${jadwal.format(new Date(iso))}–${jam.format(selesai)} WIB`;
}

const tanggal = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Jakarta",
});

export function formatTanggal(iso: string) {
  return tanggal.format(new Date(iso));
}

const jam = new Intl.DateTimeFormat("id-ID", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

export function formatJam(iso: string) {
  return jam.format(new Date(iso));
}

// Kunci pengelompokan per hari menurut WIB, mis. "2027-01-05".
export function kunciHari(iso: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(
    new Date(iso),
  );
}

const SATU_HARI = 86_400_000;

// Selisih hari kalender (WIB) antara dua waktu: 0 = hari ini, 1 = besok, dst.
export function selisihHari(dariMs: number, keIso: string) {
  const ms = (kunci: string) => Date.parse(`${kunci}T00:00:00Z`);
  return Math.round(
    (ms(kunciHari(keIso)) - ms(kunciHari(new Date(dariMs).toISOString()))) /
      SATU_HARI,
  );
}

export function labelHari(selisih: number) {
  if (selisih <= 0) return "Hari ini";
  if (selisih === 1) return "Besok";
  return `Dalam ${selisih} hari`;
}
