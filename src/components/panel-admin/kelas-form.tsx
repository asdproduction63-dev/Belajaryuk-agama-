"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  useForm,
  useWatch,
  type FieldErrors,
  type Resolver,
} from "react-hook-form";
import type { ModeKelas, Platform } from "@/db/schema";
import type { FormKelasDb } from "@/lib/data/admin-kelas";
import { formatRupiah } from "@/lib/format";
import { labelPlatform } from "@/lib/mock/katalog";
import { MAKS_KAPASITAS_GRUP, skemaKelasAdmin } from "@/lib/validasi/kelas";
import { Isian, kelasInput } from "./isian";
import {
  cocokCaraMengajar,
  type PilihanMapelKelas,
  type PilihanUstadKelas,
} from "./kelas-pilihan";

type IsianKelas = {
  judul: string;
  mapelId: string;
  ustadId: string;
  mode: ModeKelas;
  platform: Platform;
  linkMeeting: string;
  tanggal: string;
  jam: string;
  durasiMenit: number;
  kapasitas: number;
};

const NAMA_ISIAN = [
  "judul",
  "mapelId",
  "ustadId",
  "mode",
  "platform",
  "linkMeeting",
  "tanggal",
  "jam",
  "durasiMenit",
  "kapasitas",
] as const satisfies readonly (keyof IsianKelas)[];

const labelJenis: Record<ModeKelas, string> = {
  online_grup: "Online grup",
  privat_online: "Privat online (1 murid)",
  privat_offline: "Datang ke rumah murid (privat, 1 murid)",
};

const kosong: IsianKelas = {
  judul: "",
  mapelId: "",
  ustadId: "",
  mode: "online_grup",
  platform: "google_meet",
  linkMeeting: "",
  tanggal: "",
  jam: "",
  durasiMenit: 60,
  kapasitas: 20,
};

function nilaiDariKelas(k: FormKelasDb): IsianKelas {
  return {
    judul: k.judul,
    mapelId: k.mapelId,
    ustadId: k.ustadId,
    mode: k.mode,
    platform: k.platform ?? "google_meet",
    linkMeeting: k.linkMeeting,
    tanggal: k.tanggal,
    jam: k.jam,
    durasiMenit: k.durasiMenit,
    kapasitas: k.kapasitas,
  };
}

// Isi permintaan POST/PATCH: kelas di rumah tanpa platform, tautan, dan kapasitas.
function bodyKelas(n: IsianKelas) {
  const umum = {
    judul: n.judul,
    mapelId: n.mapelId,
    ustadId: n.ustadId,
    mode: n.mode,
    tanggal: n.tanggal,
    jam: n.jam,
    durasiMenit: n.durasiMenit,
  };
  return n.mode === "privat_offline"
    ? umum
    : {
        ...umum,
        platform: n.platform,
        linkMeeting: n.linkMeeting,
        kapasitas: n.kapasitas,
      };
}

type GalatApi = {
  error?: {
    kode?: string;
    pesan?: string;
    rincian?: Record<string, string[] | undefined>;
  };
};

// Form buat/ubah kelas di Panel Admin: online (grup atau privat lewat Zoom/Google Meet) atau
// datang ke rumah murid. Disimpan lewat POST /api/admin/kelas atau PATCH /api/admin/kelas/:id.
export function FormKelas({
  mapel,
  ustad,
  kelas,
}: {
  mapel: PilihanMapelKelas[];
  ustad: PilihanUstadKelas[];
  // Ada = mode ubah.
  kelas?: { id: string; data: FormKelasDb };
}) {
  const router = useRouter();
  const [mengirim, setMengirim] = useState(false);
  const [galatUmum, setGalatUmum] = useState<string | null>(null);
  const awal = kelas ? nilaiDariKelas(kelas.data) : kosong;
  const terisi = kelas?.data.terisi ?? 0;
  const adaPendaftaran = (kelas?.data.jumlahPendaftaran ?? 0) > 0;
  const keRumahAwal = awal.mode === "privat_offline";
  // Kelas yang sudah didaftari tidak bisa pindah antara online dan di rumah; kelas di rumah juga
  // tidak bisa ganti ustad (biaya transport sudah dihitung dari titik ustad itu).
  const ustadTerkunci = adaPendaftaran && keRumahAwal;

  // Skema dipilih dari jenis kelas, sama dengan API. Jadwal wajib di masa depan untuk kelas
  // baru, atau bila jadwal kelas lama diubah.
  const resolver: Resolver<IsianKelas> = async (nilai) => {
    const jadwalBerubah =
      !kelas || nilai.tanggal !== awal.tanggal || nilai.jam !== awal.jam;
    const hasil = skemaKelasAdmin(nilai.mode, {
      minKapasitas: terisi,
      sekarangMs: jadwalBerubah ? Date.now() : undefined,
    }).safeParse(bodyKelas(nilai));
    if (hasil.success) return { values: nilai, errors: {} };
    const errors: FieldErrors<IsianKelas> = {};
    for (const masalah of hasil.error.issues) {
      const nama = masalah.path[0] as keyof IsianKelas | undefined;
      if (nama && !errors[nama]) {
        errors[nama] = { type: masalah.code, message: masalah.message };
      }
    }
    return { values: {}, errors };
  };

  const {
    register,
    control,
    handleSubmit,
    setValue,
    getValues,
    setError,
    formState: { errors },
  } = useForm<IsianKelas>({ resolver, defaultValues: awal });

  const [mapelId, ustadId, mode, platform] = useWatch({
    control,
    name: ["mapelId", "ustadId", "mode", "platform"],
  });
  const keRumah = mode === "privat_offline";
  const privat = mode !== "online_grup";
  const jumlahGalat = Object.keys(errors).length;

  const bisaAjar = (u: PilihanUstadKelas, m: string, md: ModeKelas) =>
    u.mengampu.some((a) => a.mapelId === m && cocokCaraMengajar(a.mode, md));
  const ustadBoleh = ustadTerkunci
    ? ustad.filter((u) => u.id === awal.ustadId)
    : ustad;

  // Mapel yang bisa diajar dengan jenis kelas ini oleh minimal satu ustad yang boleh dipilih.
  // Mapel kelas yang sedang diubah tetap tampil.
  const mapelBisa = mapel.filter(
    (m) =>
      m.id === awal.mapelId || ustadBoleh.some((u) => bisaAjar(u, m.id, mode)),
  );
  const ustadBisa = ustadBoleh.filter(
    (u) => u.id === awal.ustadId || bisaAjar(u, mapelId, mode),
  );
  const ustadDipilih = ustad.find((u) => u.id === ustadId);
  const tarif = ustadDipilih?.mengampu.find(
    (a) => a.mapelId === mapelId && cocokCaraMengajar(a.mode, mode),
  )?.tarifPerSesi;

  // Ustad yang dipilih tidak lagi cocok dengan mapel/jenis kelas yang baru: kosongkan.
  function periksaUstad(m: string, md: ModeKelas) {
    if (ustadTerkunci) return;
    const u = ustad.find((x) => x.id === getValues("ustadId"));
    if (u && !bisaAjar(u, m, md)) setValue("ustadId", "");
  }

  async function simpan(nilai: IsianKelas) {
    setGalatUmum(null);
    setMengirim(true);
    try {
      const res = await fetch(
        kelas ? `/api/admin/kelas/${kelas.id}` : "/api/admin/kelas",
        {
          method: kelas ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(bodyKelas(nilai)),
        },
      );
      if (res.ok) {
        router.push("/panel-admin/kelas");
        router.refresh();
        return;
      }
      if (res.status === 401 || res.status === 403) {
        setGalatUmum("Masuk dengan akun admin untuk menyimpan.");
        return;
      }
      const json = (await res.json().catch(() => null)) as GalatApi | null;
      const rincian = json?.error?.rincian ?? {};
      const lain: string[] = [];
      for (const [nama, pesan] of Object.entries(rincian)) {
        if (!pesan?.[0]) continue;
        if ((NAMA_ISIAN as readonly string[]).includes(nama)) {
          setError(nama as keyof IsianKelas, {
            type: "server",
            message: pesan[0],
          });
        } else {
          lain.push(pesan[0]);
        }
      }
      setGalatUmum(
        [
          json?.error?.pesan ?? "Kelas belum tersimpan. Coba lagi.",
          ...lain,
        ].join(" "),
      );
    } catch {
      setGalatUmum(
        "Tidak terhubung ke server. Periksa koneksi lalu coba lagi.",
      );
    } finally {
      setMengirim(false);
    }
  }

  return (
    <form
      noValidate
      onSubmit={handleSubmit(simpan)}
      aria-busy={mengirim}
      className="mt-8 space-y-8"
    >
      <div role="alert" className="empty:hidden">
        {galatUmum ? (
          <p className="rounded-lg bg-destructive/10 px-4 py-3 text-destructive">
            {galatUmum}
          </p>
        ) : jumlahGalat > 0 ? (
          <p className="rounded-lg bg-destructive/10 px-4 py-3 text-destructive">
            Ada {jumlahGalat} isian yang perlu diperbaiki. Pesannya tertulis di
            bawah tiap isian.
          </p>
        ) : null}
      </div>
      {kelas && (
        <div className="rounded-lg border bg-card px-4 py-3">
          <p>
            {terisi > 0
              ? `${terisi} dari ${kelas.data.kapasitas} kursi terisi (menunggu dan disetujui).`
              : "Belum ada murid yang mendaftar di kelas ini."}
          </p>
          {adaPendaftaran && (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
              <li>
                {keRumahAwal
                  ? "Kelas ini tidak bisa diubah menjadi kelas online, karena sudah ada pendaftaran."
                  : "Kelas ini tidak bisa diubah menjadi kelas datang ke rumah, karena sudah ada pendaftaran."}
              </li>
              {keRumahAwal && (
                <li>
                  Ustad tidak bisa diganti: biaya transport murid sudah dihitung
                  dari titik berangkat ustad ini.
                </li>
              )}
              {!keRumahAwal && terisi > 0 && (
                <li>Jumlah kursi tidak bisa di bawah {terisi}.</li>
              )}
              <li>
                Bila jadwal atau tautan diubah, kabari murid yang terdaftar;
                aplikasi belum mengirim pemberitahuan otomatis.
              </li>
            </ul>
          )}
        </div>
      )}

      <fieldset className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
        <legend className="px-1 text-xl font-semibold">Kelas</legend>
        <Isian
          label="Judul kelas"
          wajib
          keterangan="Tampil di jadwal, mis. Tajwid Dasar: Hukum Nun Sukun."
          galat={errors.judul?.message}
        >
          {(p) => (
            <input
              {...p}
              {...register("judul")}
              autoComplete="off"
              className={kelasInput}
            />
          )}
        </Isian>
        <Isian
          label="Jenis kelas"
          wajib
          keterangan={
            adaPendaftaran
              ? keRumahAwal
                ? "Terkunci pada kelas datang ke rumah karena sudah ada pendaftaran."
                : "Hanya bisa berganti antara online grup dan privat online karena sudah ada pendaftaran."
              : keRumah
                ? "Ustad datang ke rumah murid. Biaya transport dihitung dari titik berangkat ustad ke alamat murid saat murid mendaftar."
                : "Kelas berlangsung lewat Zoom atau Google Meet."
          }
          galat={errors.mode?.message}
        >
          {(p) => (
            <select
              {...p}
              {...register("mode", {
                onChange: (e) => {
                  const md = e.target.value as ModeKelas;
                  if (md !== "online_grup") setValue("kapasitas", 1);
                  else if (getValues("kapasitas") < 2)
                    setValue("kapasitas", Math.max(20, terisi));
                  periksaUstad(getValues("mapelId"), md);
                },
              })}
              className={kelasInput}
            >
              {(["online_grup", "privat_online", "privat_offline"] as const)
                .filter(
                  (md) =>
                    !adaPendaftaran ||
                    (md === "privat_offline") === keRumahAwal,
                )
                .map((md) => (
                  <option key={md} value={md}>
                    {labelJenis[md]}
                  </option>
                ))}
            </select>
          )}
        </Isian>
        <div className="grid gap-5 sm:grid-cols-2">
          <Isian
            label="Mapel"
            wajib
            keterangan={
              mapelBisa.length === 0
                ? "Belum ada ustad aktif yang mengampu mapel dengan jenis kelas ini. Lengkapi data ustad dulu."
                : undefined
            }
            galat={errors.mapelId?.message}
          >
            {(p) => (
              <select
                {...p}
                {...register("mapelId", {
                  onChange: (e) =>
                    periksaUstad(e.target.value, getValues("mode")),
                })}
                className={kelasInput}
              >
                <option value="">Pilih mapel</option>
                {mapelBisa.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nama}
                  </option>
                ))}
              </select>
            )}
          </Isian>
          <Isian
            label="Ustad pengampu"
            wajib
            keterangan={
              ustadTerkunci
                ? "Terkunci karena kelas di rumah ini sudah didaftari."
                : !mapelId
                  ? "Pilih mapel dulu."
                  : ustadDipilih && !ustadDipilih.aktif
                    ? "Ustad ini sedang nonaktif. Pilih ustad lain atau aktifkan dulu."
                    : keRumah && ustadDipilih && !ustadDipilih.punyaLokasi
                      ? "Titik berangkat ustad ini belum ditandai, jadi kelas di rumah belum bisa dibuat. Lengkapi data ustad dulu."
                      : tarif !== undefined
                        ? `Tarif ustad untuk mapel ini ${formatRupiah(tarif)} per sesi.`
                        : ustadBisa.length === 0
                          ? keRumah
                            ? "Belum ada ustad yang mengampu mapel ini dengan datang ke rumah."
                            : "Belum ada ustad yang mengampu mapel ini secara online."
                          : `${ustadBisa.length} ustad mengampu mapel ini ${keRumah ? "dengan datang ke rumah" : "secara online"}.`
            }
            galat={errors.ustadId?.message}
          >
            {(p) => (
              <select {...p} {...register("ustadId")} className={kelasInput}>
                {!ustadTerkunci && (
                  <option value="">
                    {mapelId ? "Pilih ustad" : "Pilih mapel dulu"}
                  </option>
                )}
                {ustadBisa.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nama}
                    {!u.aktif ? " (nonaktif)" : ""}
                    {keRumah && !u.punyaLokasi
                      ? " (titik berangkat belum ditandai)"
                      : ""}
                  </option>
                ))}
              </select>
            )}
          </Isian>
        </div>
        {!keRumah && (
          <Isian
            label="Jumlah kursi"
            wajib
            keterangan={
              privat
                ? "Kelas privat selalu untuk 1 murid."
                : `2 sampai ${MAKS_KAPASITAS_GRUP} murid${terisi > 0 ? `, minimal ${terisi} (sudah terisi)` : ""}.`
            }
            galat={errors.kapasitas?.message}
          >
            {(p) => (
              <input
                {...p}
                {...register("kapasitas", { valueAsNumber: true })}
                type="number"
                inputMode="numeric"
                min={privat ? 1 : Math.max(2, terisi)}
                max={privat ? 1 : MAKS_KAPASITAS_GRUP}
                readOnly={privat}
                className={kelasInput}
              />
            )}
          </Isian>
        )}
      </fieldset>

      <fieldset className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
        <legend className="px-1 text-xl font-semibold">Jadwal (WIB)</legend>
        <div className="grid gap-5 sm:grid-cols-3">
          <Isian label="Tanggal" wajib galat={errors.tanggal?.message}>
            {(p) => (
              <input
                {...p}
                {...register("tanggal")}
                type="date"
                className={kelasInput}
              />
            )}
          </Isian>
          <Isian label="Jam mulai" wajib galat={errors.jam?.message}>
            {(p) => (
              <input
                {...p}
                {...register("jam")}
                type="time"
                step={300}
                className={kelasInput}
              />
            )}
          </Isian>
          <Isian
            label="Durasi (menit)"
            wajib
            galat={errors.durasiMenit?.message}
          >
            {(p) => (
              <input
                {...p}
                {...register("durasiMenit", { valueAsNumber: true })}
                type="number"
                inputMode="numeric"
                min={30}
                max={240}
                step={15}
                className={kelasInput}
              />
            )}
          </Isian>
        </div>
      </fieldset>

      {keRumah ? (
        <section className="rounded-xl border bg-card p-4 sm:p-6">
          <h2 className="font-sans text-xl font-semibold">Tempat belajar</h2>
          <p className="mt-2 text-muted-foreground">
            Di rumah murid. Kelas ini untuk 1 murid dan tidak memakai tautan
            meeting; alamat diisi murid saat mendaftar.
          </p>
        </section>
      ) : (
        <fieldset className="space-y-5 rounded-xl border bg-card p-4 sm:p-6">
          <legend className="px-1 text-xl font-semibold">Ruang online</legend>
          <Isian label="Platform" wajib galat={errors.platform?.message}>
            {(p) => (
              <select {...p} {...register("platform")} className={kelasInput}>
                <option value="ruang_kelas">{labelPlatform.ruang_kelas}</option>
                <option value="google_meet">{labelPlatform.google_meet}</option>
                <option value="zoom">{labelPlatform.zoom}</option>
              </select>
            )}
          </Isian>
          {platform === "ruang_kelas" ? (
            <p className="text-muted-foreground">
              Kelas berlangsung di halaman ruang kelas Belajar Yuk, jadi tidak
              perlu tautan. Ruang terbuka 15 menit sebelum jadwal untuk ustad
              dan murid yang disetujui.
            </p>
          ) : (
            <Isian
              label="Tautan meeting"
              keterangan={`Boleh diisi nanti; selama kosong, kelas ditandai di daftar kelas. Hanya murid yang disetujui yang melihatnya. Contoh: ${
                platform === "zoom"
                  ? "https://us02web.zoom.us/j/…"
                  : "https://meet.google.com/…"
              }`}
              galat={errors.linkMeeting?.message}
            >
              {(p) => (
                <input
                  {...p}
                  {...register("linkMeeting")}
                  type="url"
                  inputMode="url"
                  autoComplete="off"
                  className={kelasInput}
                />
              )}
            </Isian>
          )}
        </fieldset>
      )}

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={mengirim}
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
        >
          {mengirim ? "Menyimpan…" : kelas ? "Simpan perubahan" : "Buat kelas"}
        </button>
        <Link
          href="/panel-admin/kelas"
          className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
        >
          Batal
        </Link>
      </div>
    </form>
  );
}
