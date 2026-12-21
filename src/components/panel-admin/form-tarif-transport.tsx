"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import type { TarifTransportAdmin } from "@/lib/data/admin-pengaturan";
import { formatRupiah } from "@/lib/format";
import { formatKm } from "@/lib/transport";
import {
  MAKS_TARIF_PER_KM,
  skemaTarifTransport,
  type DataTarifTransport,
} from "@/lib/validasi/pengaturan";
import { Isian, kelasInput } from "./isian";

// Jarak contoh untuk pratinjau biaya; sama dengan pembulatan aplikasi (1 angka desimal).
const JARAK_CONTOH = [2, 5, 10];

// Tarif siap pilih di dropdown; tarif lain diisi lewat pilihan "Isi sendiri".
const TARIF_SIAP = [3000];
const ISI_SENDIRI = "sendiri";

const waktuUbah = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

type Galat = { pesan: string; muatUlang?: boolean };

// Ubah tarif transport per km. Dua langkah: isi lalu konfirmasi, karena tarif ini dipakai
// untuk semua perhitungan transport berikutnya. Simpan lewat PUT ke API admin dengan tarif
// yang tampil saat halaman dimuat, supaya perubahan admin lain tidak tertimpa diam-diam.
export function FormTarifTransport({ tarif }: { tarif: TarifTransportAdmin }) {
  const router = useRouter();
  const berlaku = tarif.tarifPerKm;
  const [konfirmasi, setKonfirmasi] = useState<number | null>(null);
  const [menyimpan, setMenyimpan] = useState(false);
  const [kabar, setKabar] = useState("");
  const [galat, setGalat] = useState<Galat | null>(null);
  const tombolSimpan = useRef<HTMLButtonElement>(null);
  const tombolYa = useRef<HTMLButtonElement>(null);
  // Fokus pindah ke tombol "Ya" saat konfirmasi muncul, dan kembali ke "Simpan tarif" sesudahnya.
  const sudahKonfirmasi = useRef(false);
  useEffect(() => {
    if (konfirmasi !== null) {
      sudahKonfirmasi.current = true;
      tombolYa.current?.focus();
    } else if (sudahKonfirmasi.current) {
      sudahKonfirmasi.current = false;
      tombolSimpan.current?.focus();
    }
  }, [konfirmasi]);

  const [pilihan, setPilihan] = useState(
    TARIF_SIAP.includes(berlaku) ? String(berlaku) : ISI_SENDIRI,
  );
  const isiSendiri = pilihan === ISI_SENDIRI;

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    setFocus,
    formState: { errors },
  } = useForm<DataTarifTransport>({
    resolver: zodResolver(skemaTarifTransport),
    defaultValues: { tarifPerKm: berlaku },
  });
  const isian = useWatch({ control, name: "tarifPerKm" });
  const pratinjau = Number.isSafeInteger(isian) && isian >= 0 ? isian : null;

  function periksa(d: DataTarifTransport) {
    setKabar("");
    setGalat(null);
    if (d.tarifPerKm === berlaku) {
      setKabar("Tarif sama dengan yang berlaku, tidak ada yang diubah.");
      return;
    }
    setKonfirmasi(d.tarifPerKm);
  }

  async function simpan() {
    if (konfirmasi === null) return;
    setGalat(null);
    setMenyimpan(true);
    try {
      const res = await fetch("/api/admin/pengaturan/tarif-transport", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tarifPerKm: konfirmasi,
          tarifSebelumnya: berlaku,
        }),
      });
      if (res.ok) {
        setKabar(
          `Tarif transport sekarang ${formatRupiah(konfirmasi)} per km.`,
        );
        setKonfirmasi(null);
        router.refresh();
        return;
      }
      const json = (await res.json().catch(() => null)) as {
        error?: {
          kode?: string;
          pesan?: string;
          rincian?: Record<string, string[]>;
        };
      } | null;
      const e = json?.error;
      setKonfirmasi(null);
      if (res.status === 401 || res.status === 403) {
        setGalat({ pesan: "Masuk dengan akun admin untuk menyimpan." });
      } else if (e?.kode === "tarif_berubah") {
        setGalat({
          pesan:
            e.pesan ??
            "Tarif sudah diubah admin lain. Muat ulang halaman lalu periksa lagi.",
          muatUlang: true,
        });
      } else if (e?.rincian?.tarifPerKm?.[0]) {
        setError(
          "tarifPerKm",
          { message: e.rincian.tarifPerKm[0] },
          { shouldFocus: true },
        );
      } else {
        setGalat({ pesan: e?.pesan ?? "Tarif belum tersimpan. Coba lagi." });
      }
    } catch {
      setGalat({
        pesan: "Tidak terhubung ke server. Periksa koneksi lalu coba lagi.",
      });
    } finally {
      setMenyimpan(false);
    }
  }

  return (
    <div className="mt-8 space-y-6">
      <section
        aria-labelledby="judul-berlaku"
        className="rounded-xl border bg-card p-4 sm:p-6"
      >
        <h2 id="judul-berlaku" className="font-sans text-lg font-semibold">
          Tarif yang berlaku
        </h2>
        <p className="mt-1 text-3xl font-semibold text-primary">
          {formatRupiah(berlaku)}{" "}
          <span className="text-lg font-normal text-muted-foreground">
            per km
          </span>
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          {tarif.diubahOleh && tarif.diperbaruiPada
            ? `Terakhir diubah ${tarif.diubahOleh.nama} pada ${waktuUbah.format(new Date(tarif.diperbaruiPada))} WIB.`
            : "Masih tarif bawaan, belum pernah diubah admin."}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Biaya transport = jarak dari titik berangkat ustad ke rumah murid
          (dibulatkan 0,1 km) × tarif per km. Hanya untuk kelas privat di rumah
          murid.
        </p>
      </section>

      <form
        noValidate
        onSubmit={handleSubmit(periksa)}
        className="space-y-5 rounded-xl border bg-card p-4 sm:p-6"
      >
        <h2 className="font-sans text-lg font-semibold">Ubah tarif</h2>
        <Isian label="Tarif per km" wajib>
          {(p) => (
            <select
              {...p}
              value={pilihan}
              onChange={(e) => {
                const v = e.target.value;
                setPilihan(v);
                setKonfirmasi(null);
                if (v === ISI_SENDIRI) {
                  // Tunggu isian muncul dulu, baru pindahkan fokus ke sana.
                  setTimeout(() => setFocus("tarifPerKm"), 0);
                } else {
                  setValue("tarifPerKm", Number(v), { shouldValidate: true });
                }
              }}
              className={`${kelasInput} sm:max-w-xs`}
            >
              {TARIF_SIAP.map((t) => (
                <option key={t} value={String(t)}>
                  {formatRupiah(t)} per km
                </option>
              ))}
              <option value={ISI_SENDIRI}>Isi sendiri</option>
            </select>
          )}
        </Isian>

        {isiSendiri && (
          <Isian
            label="Tarif per km (Rp)"
            wajib
            keterangan={`0 sampai ${formatRupiah(MAKS_TARIF_PER_KM)}. Isi 0 bila transport digratiskan.`}
            galat={errors.tarifPerKm?.message}
          >
            {(p) => (
              <input
                {...p}
                {...register("tarifPerKm", {
                  valueAsNumber: true,
                  onChange: () => setKonfirmasi(null),
                })}
                type="number"
                inputMode="numeric"
                min={0}
                max={MAKS_TARIF_PER_KM}
                step={500}
                className={`${kelasInput} sm:max-w-xs`}
              />
            )}
          </Isian>
        )}

        <div>
          <p className="font-medium">Contoh biaya dengan tarif ini</p>
          <table className="mt-2 w-full max-w-md text-left">
            <thead className="text-sm text-muted-foreground">
              <tr>
                <th scope="col" className="py-1 font-normal">
                  Jarak
                </th>
                <th scope="col" className="py-1 font-normal">
                  Sekarang
                </th>
                <th scope="col" className="py-1 font-normal">
                  Dengan tarif baru
                </th>
              </tr>
            </thead>
            <tbody>
              {JARAK_CONTOH.map((km) => (
                <tr key={km} className="border-t">
                  <td className="py-2">{formatKm(km)}</td>
                  <td className="py-2">{formatRupiah(km * berlaku)}</td>
                  <td className="py-2 font-medium">
                    {pratinjau === null ? "–" : formatRupiah(km * pratinjau)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-sm text-muted-foreground">
          Tarif baru dipakai untuk perhitungan transport berikutnya.{" "}
          {tarif.jumlahTersimpan > 0
            ? `${tarif.jumlahTersimpan} perhitungan yang sudah tersimpan di pendaftaran tetap memakai tarif saat dihitung.`
            : "Perhitungan yang sudah tersimpan tetap memakai tarif saat dihitung."}
        </p>

        {konfirmasi === null ? (
          <button
            ref={tombolSimpan}
            type="submit"
            className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Simpan tarif
          </button>
        ) : (
          <div
            role="alert"
            className="rounded-lg border border-primary/40 bg-secondary p-4"
          >
            <p>
              Ubah tarif dari <strong>{formatRupiah(berlaku)}</strong> menjadi{" "}
              <strong>{formatRupiah(konfirmasi)}</strong> per km? Murid yang
              menghitung atau mendaftar setelah ini melihat biaya dengan tarif
              baru.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                ref={tombolYa}
                onClick={simpan}
                disabled={menyimpan}
                className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
              >
                {menyimpan ? "Menyimpan…" : "Ya, ubah tarif"}
              </button>
              <button
                type="button"
                onClick={() => setKonfirmasi(null)}
                disabled={menyimpan}
                className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium"
              >
                Batal
              </button>
            </div>
          </div>
        )}
        {galat && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/40 bg-destructive/5 p-4"
          >
            <p className="font-medium text-destructive">{galat.pesan}</p>
            {galat.muatUlang && (
              <button
                type="button"
                onClick={() => {
                  setGalat(null);
                  router.refresh();
                }}
                className="mt-2 inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium"
              >
                Muat ulang tarif
              </button>
            )}
          </div>
        )}
        <p
          role="status"
          aria-live="polite"
          className="font-medium text-primary empty:hidden"
        >
          {kabar}
        </p>
      </form>
    </div>
  );
}
