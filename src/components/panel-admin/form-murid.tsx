"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Controller,
  useForm,
  useWatch,
  type FieldErrors,
  type Resolver,
} from "react-hook-form";
import {
  PenandaRumah,
  type IstilahTitik,
} from "@/components/peta/penanda-rumah";
import { Textarea } from "@/components/ui/textarea";
import {
  skemaTambahMurid,
  skemaUbahMurid,
  type DataTambahMurid,
} from "@/lib/validasi/murid";
import { Isian, kelasInput } from "./isian";
import { KartuAkunBaru } from "./ustad-murid-akun-baru";
import { kirimAdmin } from "./ustad-murid-kirim";

const istilahRumahMurid: IstilahTitik = {
  objek: "rumah murid",
  legenda: "Rumah murid",
  huruf: "R",
  tooltip: "Rumah murid (bisa digeser)",
  hapus: "Hapus tanda rumah",
  awalanKoordinat: "Titik rumah",
  belum: "Rumah belum ditandai",
};

export type NilaiAwalMurid = Omit<DataTambahMurid, "email">;

const kosong: DataTambahMurid = {
  nama: "",
  email: "",
  telepon: "",
  wilayah: "",
  alamat: "",
  lokasi: null,
};

const ISIAN_FORM = [
  "nama",
  "email",
  "telepon",
  "wilayah",
  "alamat",
  "lokasi",
] as const;

type AkunBaru = { nama: string; email: string; passwordSementara: string };

// Form tambah/ubah murid di Panel Admin. Tambah → POST /api/admin/murid (membuat akun masuk),
// ubah → PATCH /api/admin/murid/:id.
export function FormMurid({
  mode,
  muridId,
  nilaiAwal,
}: {
  mode: "tambah" | "ubah";
  muridId?: string;
  nilaiAwal?: NilaiAwalMurid;
}) {
  const router = useRouter();
  const [akunBaru, setAkunBaru] = useState<AkunBaru | null>(null);
  const [jumlahGalat, setJumlahGalat] = useState(0);
  const [galatServer, setGalatServer] = useState("");

  // Mode ubah tidak punya kolom email; skemanya sama tanpa email.
  const resolver = zodResolver(
    mode === "tambah" ? skemaTambahMurid : skemaUbahMurid,
  ) as unknown as Resolver<DataTambahMurid>;

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DataTambahMurid>({
    resolver,
    defaultValues: nilaiAwal ? { ...nilaiAwal, email: "" } : kosong,
  });
  const alamat = useWatch({ control, name: "alamat" }) ?? "";

  if (akunBaru) {
    return (
      <KartuAkunBaru
        judul="Murid ditambahkan"
        nama={akunBaru.nama}
        email={akunBaru.email}
        passwordSementara={akunBaru.passwordSementara}
        kembaliKe="/panel-admin/murid"
        labelKembali="Kembali ke daftar murid"
        labelTambahLagi="Tambah murid lain"
        onTambahLagi={() => {
          reset(kosong);
          setAkunBaru(null);
        }}
      />
    );
  }

  const hitungGalat = (e: FieldErrors<DataTambahMurid>) => {
    setGalatServer("");
    setJumlahGalat(Object.keys(e).length);
  };

  const kirim = async (data: DataTambahMurid) => {
    setGalatServer("");
    setJumlahGalat(0);
    const { email, ...dataUbah } = data;
    const hasil =
      mode === "tambah"
        ? await kirimAdmin<{ id: string; passwordSementara: string }>(
            "/api/admin/murid",
            "POST",
            data,
          )
        : await kirimAdmin(
            `/api/admin/murid/${encodeURIComponent(muridId ?? "")}`,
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
    router.push("/panel-admin/murid");
    router.refresh();
  };

  return (
    <form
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
        jumlahGalat > 0 &&
        Object.keys(errors).length > 0 && (
          <p
            role="alert"
            className="rounded-lg bg-destructive/10 px-4 py-3 text-destructive"
          >
            Ada {Object.keys(errors).length} isian yang perlu diperbaiki.
            Pesannya tertulis di bawah tiap isian.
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
            keterangan="Murid masuk ke Kelas Saya dengan email ini."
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
          keterangan="Boleh dikosongkan. Dipakai admin dan ustad pengampu untuk menghubungi murid."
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
          keterangan="Kecamatan dan kota, mis. Beji, Depok."
          galat={errors.wilayah?.message}
        >
          {(p) => (
            <input {...p} {...register("wilayah")} className={kelasInput} />
          )}
        </Isian>
      </fieldset>

      <fieldset className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
        <legend className="px-1 text-xl font-semibold">
          Alamat dan titik rumah
        </legend>
        <p className="text-sm text-muted-foreground">
          Diperlukan untuk kelas privat di rumah: jarak dan biaya transport
          dihitung dari titik ini. Hanya admin, ustad pengampu, dan murid itu
          sendiri yang bisa melihatnya.
          {mode === "ubah" &&
            " Mengubah titik tidak mengubah biaya transport pendaftaran yang sudah ada."}
        </p>
        <Isian
          label="Alamat rumah"
          keterangan={`Boleh dikosongkan. ${alamat.length}/500 huruf.`}
          galat={errors.alamat?.message}
        >
          {(p) => (
            <Textarea
              {...p}
              {...register("alamat")}
              rows={3}
              className="text-base md:text-base"
            />
          )}
        </Isian>
        {errors.lokasi?.message && (
          <p className="text-sm text-destructive" role="alert">
            {errors.lokasi.message}
          </p>
        )}
        <Controller
          control={control}
          name="lokasi"
          render={({ field }) => (
            <PenandaRumah
              nilai={field.value}
              onUbah={field.onChange}
              istilah={istilahRumahMurid}
            />
          )}
        />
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
              ? "Tambah murid"
              : "Simpan perubahan"}
        </button>
        <Link
          href="/panel-admin/murid"
          className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
        >
          Batal
        </Link>
      </div>
    </form>
  );
}
