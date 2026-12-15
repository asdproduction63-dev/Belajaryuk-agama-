"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import {
  Controller,
  useFieldArray,
  useForm,
  useWatch,
  type FieldErrors,
  type Resolver,
} from "react-hook-form";
import { Textarea } from "@/components/ui/textarea";
import { Isian, kelasInput } from "./isian";
import {
  PenandaRumah,
  type IstilahTitik,
} from "@/components/peta/penanda-rumah";
import { formatRupiah } from "@/lib/format";
import { labelModeMengajar } from "@/lib/mock/katalog";
import {
  CARA_MENGAJAR,
  skemaTambahUstad,
  skemaUbahUstad,
  type DataTambahUstad,
} from "@/lib/validasi/ustad";
import { KartuAkunBaru } from "./ustad-murid-akun-baru";
import { kirimAdmin } from "./ustad-murid-kirim";

const istilahUstad: IstilahTitik = {
  objek: "titik berangkat ustad",
  legenda: "Titik berangkat ustad",
  huruf: "U",
  tooltip: "Titik berangkat ustad (bisa digeser)",
  hapus: "Hapus tanda",
  awalanKoordinat: "Titik ustad",
  belum: "Titik belum ditandai",
};

export type NilaiAwalUstad = Omit<DataTambahUstad, "email">;

export type PilihanMapel = { id: string; nama: string; indukId: string | null };

const kosong: DataTambahUstad = {
  nama: "",
  email: "",
  telepon: "",
  wilayah: "",
  bio: "",
  lokasi: null,
  mengampu: [{ mapelId: "", mode: "online", tarifPerSesi: Number.NaN }],
};

const ISIAN_FORM = [
  "nama",
  "email",
  "telepon",
  "wilayah",
  "bio",
  "lokasi",
  "mengampu",
] as const;

type AkunBaru = { nama: string; email: string; passwordSementara: string };

// Form tambah/ubah ustad di Panel Admin. Tambah → POST /api/admin/ustad (membuat akun masuk),
// ubah → PATCH /api/admin/ustad/:id. Tarif per sesi tiap mapel diubah di sini.
export function FormUstad({
  mode,
  mapel,
  ustadId,
  nilaiAwal,
}: {
  mode: "tambah" | "ubah";
  mapel: PilihanMapel[];
  ustadId?: string;
  nilaiAwal?: NilaiAwalUstad;
}) {
  const router = useRouter();
  const [akunBaru, setAkunBaru] = useState<AkunBaru | null>(null);
  const [jumlahGalat, setJumlahGalat] = useState(0);
  const [galatServer, setGalatServer] = useState("");
  const idForm = useId();

  // Mode ubah tidak punya kolom email; skemanya sama tanpa email.
  const resolver = zodResolver(
    mode === "tambah" ? skemaTambahUstad : skemaUbahUstad,
  ) as unknown as Resolver<DataTambahUstad>;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitted, isSubmitting },
  } = useForm<DataTambahUstad>({
    resolver,
    defaultValues: nilaiAwal ? { ...nilaiAwal, email: "" } : kosong,
  });
  const { fields, append, remove } = useFieldArray({
    control,
    name: "mengampu",
  });
  const mengampu = useWatch({ control, name: "mengampu" });
  const bio = useWatch({ control, name: "bio" }) ?? "";
  const perluLokasi = mengampu?.some((m) => m.mode !== "online");

  // Hanya mapel tanpa sub-mapel yang bisa dipilih, kecuali yang sudah tercatat diampu.
  const sudahDiampu = new Set(nilaiAwal?.mengampu.map((m) => m.mapelId));
  const urutanMapel = mapel.filter(
    (m) =>
      m.indukId !== null ||
      !mapel.some((s) => s.indukId === m.id) ||
      sudahDiampu.has(m.id),
  );

  if (akunBaru) {
    return (
      <KartuAkunBaru
        judul="Ustad ditambahkan"
        nama={akunBaru.nama}
        email={akunBaru.email}
        passwordSementara={akunBaru.passwordSementara}
        kembaliKe="/panel-admin/ustad"
        labelKembali="Kembali ke daftar ustad"
        labelTambahLagi="Tambah ustad lain"
        onTambahLagi={() => {
          reset(kosong);
          setAkunBaru(null);
        }}
      />
    );
  }

  const hitungGalat = (e: FieldErrors<DataTambahUstad>) => {
    setGalatServer("");
    const { mengampu: m, ...lain } = e;
    const dalamMengampu = Array.isArray(m)
      ? m.reduce<number>(
          (n, baris) => n + (baris ? Object.keys(baris).length : 0),
          0,
        )
      : m
        ? 1
        : 0;
    setJumlahGalat(Object.keys(lain).length + dalamMengampu);
  };

  const kirim = async (data: DataTambahUstad) => {
    setGalatServer("");
    setJumlahGalat(0);
    const { email, ...dataUbah } = data;
    const hasil =
      mode === "tambah"
        ? await kirimAdmin<{ id: string; passwordSementara: string }>(
            "/api/admin/ustad",
            "POST",
            data,
          )
        : await kirimAdmin(
            `/api/admin/ustad/${encodeURIComponent(ustadId ?? "")}`,
            "PATCH",
            dataUbah,
          );

    if (!hasil.ok) {
      const lainnya: string[] = [];
      for (const [isian, pesan] of Object.entries(hasil.rincian)) {
        if ((ISIAN_FORM as readonly string[]).includes(isian)) {
          setError(isian as (typeof ISIAN_FORM)[number], {
            type: "server",
            message: pesan[0],
          });
        } else {
          lainnya.push(pesan[0]);
        }
      }
      setGalatServer([hasil.pesan, ...lainnya].join(" "));
      return;
    }

    if (mode === "tambah") {
      const { passwordSementara } = hasil.data as {
        passwordSementara: string;
      };
      setAkunBaru({ nama: data.nama, email, passwordSementara });
      return;
    }
    router.push("/panel-admin/ustad");
    router.refresh();
  };

  return (
    <form
      id={idForm}
      noValidate
      onSubmit={handleSubmit(kirim, hitungGalat)}
      className="mt-8 space-y-8"
    >
      {galatServer ? (
        <p
          role="alert"
          className="rounded-lg bg-destructive/10 px-4 py-3 text-destructive"
        >
          {galatServer}
        </p>
      ) : (
        isSubmitted &&
        jumlahGalat > 0 &&
        Object.keys(errors).length > 0 && (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 px-4 py-3 text-destructive"
          >
            Ada {jumlahGalat} isian yang perlu diperbaiki. Pesannya tertulis di
            bawah tiap isian.
          </p>
        )
      )}

      <fieldset className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
        <legend className="px-1 text-xl font-semibold">Profil</legend>
        <Isian label="Nama lengkap" wajib galat={errors.nama?.message}>
          {(p) => (
            <input
              {...p}
              {...register("nama")}
              autoComplete="off"
              className={kelasInput}
            />
          )}
        </Isian>
        {mode === "tambah" && (
          <Isian
            label="Email untuk masuk"
            wajib
            keterangan="Ustad masuk ke Panel Ustad dengan email ini. Password sementara dibuat otomatis setelah disimpan."
            galat={errors.email?.message}
          >
            {(p) => (
              <input
                {...p}
                {...register("email")}
                type="email"
                inputMode="email"
                autoComplete="off"
                className={kelasInput}
              />
            )}
          </Isian>
        )}
        <Isian
          label="Nomor WhatsApp"
          keterangan="Boleh dikosongkan. Hanya admin yang melihatnya."
          galat={errors.telepon?.message}
        >
          {(p) => (
            <input
              {...p}
              {...register("telepon")}
              type="tel"
              inputMode="tel"
              placeholder="08xx xxxx xxxx"
              className={kelasInput}
            />
          )}
        </Isian>
        <Isian
          label="Wilayah"
          wajib
          keterangan="Kota atau kecamatan, tampil di profil publik."
          galat={errors.wilayah?.message}
        >
          {(p) => (
            <input {...p} {...register("wilayah")} className={kelasInput} />
          )}
        </Isian>
        <Isian
          label="Bio singkat"
          keterangan={`Tampil di profil publik. ${bio.length}/500 huruf.`}
          galat={errors.bio?.message}
        >
          {(p) => (
            <Textarea
              {...p}
              {...register("bio")}
              rows={3}
              className="text-base md:text-base"
            />
          )}
        </Isian>
      </fieldset>

      <fieldset className="rounded-xl border bg-card p-4 sm:p-6">
        <legend className="px-1 text-xl font-semibold">
          Mapel yang diampu dan tarifnya
        </legend>
        <p className="text-sm text-muted-foreground">
          Tarif per sesi adalah harga yang dibayar murid untuk satu pertemuan
          mapel itu, belum termasuk transport. Harga ini tampil di katalog.
        </p>
        {mapel.length === 0 && (
          <p className="mt-2 text-sm font-medium text-destructive">
            Belum ada mapel. Tambahkan mapel dulu di halaman{" "}
            <Link
              href="/panel-admin/mapel"
              className="underline underline-offset-4"
            >
              Mapel
            </Link>
            .
          </p>
        )}
        {typeof errors.mengampu?.message === "string" && (
          <p className="mt-2 text-sm text-destructive">
            {errors.mengampu.message}
          </p>
        )}
        <ol className="mt-4 space-y-4">
          {fields.map((f, i) => {
            const g = errors.mengampu?.[i];
            const tarif = mengampu?.[i]?.tarifPerSesi;
            return (
              <li key={f.id} className="rounded-lg border p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-medium">Mapel {i + 1}</p>
                  {fields.length > 1 && (
                    <button
                      type="button"
                      onClick={() => remove(i)}
                      aria-label={`Hapus mapel ${i + 1}`}
                      className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-destructive underline underline-offset-4"
                    >
                      Hapus mapel ini
                    </button>
                  )}
                </div>
                <div className="mt-2 grid gap-4 sm:grid-cols-3">
                  <Isian label="Mapel" wajib galat={g?.mapelId?.message}>
                    {(p) => (
                      <select
                        {...p}
                        {...register(`mengampu.${i}.mapelId`)}
                        className={kelasInput}
                      >
                        <option value="">Pilih mapel</option>
                        {urutanMapel.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.nama}
                          </option>
                        ))}
                      </select>
                    )}
                  </Isian>
                  <Isian label="Cara mengajar" wajib galat={g?.mode?.message}>
                    {(p) => (
                      <select
                        {...p}
                        {...register(`mengampu.${i}.mode`)}
                        className={kelasInput}
                      >
                        {CARA_MENGAJAR.map((c) => (
                          <option key={c} value={c}>
                            {labelModeMengajar[c]}
                          </option>
                        ))}
                      </select>
                    )}
                  </Isian>
                  <Isian
                    label="Tarif per sesi (Rp)"
                    wajib
                    keterangan={
                      Number.isFinite(tarif) && tarif! > 0
                        ? formatRupiah(tarif!)
                        : "Harga satu pertemuan."
                    }
                    galat={g?.tarifPerSesi?.message}
                  >
                    {(p) => (
                      <input
                        {...p}
                        {...register(`mengampu.${i}.tarifPerSesi`, {
                          valueAsNumber: true,
                        })}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        step={1000}
                        placeholder="75000"
                        className={kelasInput}
                      />
                    )}
                  </Isian>
                </div>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          onClick={() =>
            append({ mapelId: "", mode: "online", tarifPerSesi: Number.NaN })
          }
          className="mt-4 inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
        >
          Tambah mapel
        </button>
      </fieldset>

      <fieldset className="rounded-xl border bg-card p-4 sm:p-6">
        <legend className="px-1 text-xl font-semibold">
          Titik berangkat{perluLokasi ? " (wajib)" : ""}
        </legend>
        <p className="text-sm text-muted-foreground">
          {perluLokasi
            ? "Wajib karena ustad mengajar di rumah murid: jarak dan biaya transport dihitung dari titik ini."
            : "Hanya perlu bila ustad mengajar di rumah murid."}{" "}
          Cukup tandai pusat kelurahan atau kecamatan, bukan alamat rumah
          persis, karena titik ini tampil di peta transport.
        </p>
        {errors.lokasi?.message && (
          <p className="mt-2 text-sm text-destructive" role="alert">
            {errors.lokasi.message}
          </p>
        )}
        <div className="mt-4">
          <Controller
            control={control}
            name="lokasi"
            render={({ field }) => (
              <PenandaRumah
                nilai={field.value}
                onUbah={field.onChange}
                istilah={istilahUstad}
              />
            )}
          />
        </div>
      </fieldset>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-70"
        >
          {isSubmitting
            ? "Menyimpan…"
            : mode === "tambah"
              ? "Tambah ustad"
              : "Simpan perubahan"}
        </button>
        <Link
          href="/panel-admin/ustad"
          className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
        >
          Batal
        </Link>
      </div>
    </form>
  );
}
