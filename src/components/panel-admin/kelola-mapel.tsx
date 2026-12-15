"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Textarea } from "@/components/ui/textarea";
import type { MapelAdminDb } from "@/lib/data/admin-mapel";
import { skemaMapel, type DataMapel } from "@/lib/validasi/mapel";
import { Isian, kelasInput } from "./isian";

// Form yang sedang terbuka: tambah (opsional langsung di bawah mapel utama) atau ubah satu mapel.
type Sunting =
  { jenis: "tambah"; indukId: string } | { jenis: "ubah"; id: string } | null;

type GalatApi = {
  kode?: string;
  pesan?: string;
  rincian?: Record<string, string[]>;
};

type HasilApi = { ok: true } | { ok: false; pesan: string; galat?: GalatApi };

const samaNama = (a: string, b: string) =>
  a.trim().toLocaleLowerCase("id-ID") === b.trim().toLocaleLowerCase("id-ID");

// Kirim ke /api/admin/mapel dan ubah jawaban gagal menjadi pesan untuk admin.
async function kirimApi(
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: DataMapel,
): Promise<HasilApi> {
  try {
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.ok) return { ok: true };
    if (res.status === 401 || res.status === 403) {
      return { ok: false, pesan: "Masuk dengan akun admin untuk menyimpan." };
    }
    const json = (await res.json().catch(() => null)) as {
      error?: GalatApi;
    } | null;
    return {
      ok: false,
      pesan: json?.error?.pesan ?? "Perubahan belum tersimpan. Coba lagi.",
      galat: json?.error,
    };
  } catch {
    return {
      ok: false,
      pesan: "Tidak terhubung ke server. Periksa koneksi lalu coba lagi.",
    };
  }
}

// Kelola mapel dan sub-mapel. Data dari database; setiap perubahan lewat API admin lalu
// halaman dimuat ulang dari server.
export function KelolaMapel({ mapel }: { mapel: MapelAdminDb[] }) {
  const router = useRouter();
  const [sunting, setSunting] = useState<Sunting>(null);
  const [hapus, setHapus] = useState<string | null>(null);
  const [menghapus, setMenghapus] = useState(false);
  const [galatHapus, setGalatHapus] = useState("");
  const [kabar, setKabar] = useState("");

  const utama = mapel.filter((m) => !m.indukId);
  const subDari = (id: string) => mapel.filter((m) => m.indukId === id);

  function selesaiSimpan(pesan: string) {
    setSunting(null);
    setKabar(pesan);
    router.refresh();
  }

  async function hapusMapel(m: MapelAdminDb) {
    setGalatHapus("");
    setMenghapus(true);
    const hasil = await kirimApi(
      `/api/admin/mapel/${encodeURIComponent(m.id)}`,
      "DELETE",
    );
    setMenghapus(false);
    if (!hasil.ok) {
      setGalatHapus(hasil.pesan);
      return;
    }
    setHapus(null);
    setKabar(`${m.nama} dihapus.`);
    router.refresh();
  }

  const tutupHapus = () => {
    setHapus(null);
    setGalatHapus("");
  };

  const bukaForm = (s: Sunting) => {
    tutupHapus();
    setKabar("");
    setSunting(s);
  };

  const formUntuk = (s: Sunting) =>
    s && (
      <FormMapel
        key={s.jenis === "ubah" ? s.id : `tambah-${s.indukId}`}
        sunting={s}
        mapel={mapel}
        onSelesai={selesaiSimpan}
        onBatal={() => setSunting(null)}
      />
    );

  const baris = (m: MapelAdminDb, sub: boolean) => {
    const jumlahSub = Math.max(m.jumlahSub, subDari(m.id).length);
    const alasanTolak =
      m.jumlahUstad > 0 || m.jumlahKelas > 0
        ? `Tidak bisa dihapus: masih diampu ${m.jumlahUstad} ustad dan dipakai ${m.jumlahKelas} kelas. Ubah dulu data ustad dan kelasnya.`
        : jumlahSub > 0
          ? `Tidak bisa dihapus: masih punya ${jumlahSub} sub-mapel. Hapus atau pindahkan sub-mapelnya dulu.`
          : null;
    const sedangUbah = sunting?.jenis === "ubah" && sunting.id === m.id;

    return (
      <div className={sub ? "border-t py-4 pl-4 sm:pl-6" : "p-4 sm:p-6"}>
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <h3
              className={
                sub ? "text-lg font-semibold" : "text-xl font-semibold"
              }
            >
              {m.nama}
              {m.ikon && (
                <span
                  lang="ar"
                  dir="rtl"
                  className="ms-2 font-normal text-muted-foreground"
                >
                  {m.ikon}
                </span>
              )}
            </h3>
            <p className="mt-1 text-muted-foreground">{m.deskripsi}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {m.jumlahUstad} ustad mengampu · {m.jumlahKelas} kelas
            </p>
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => bukaForm({ jenis: "ubah", id: m.id })}
              aria-label={`Ubah ${m.nama}`}
              className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-primary underline underline-offset-4"
            >
              Ubah
            </button>
            <button
              type="button"
              onClick={() => {
                setSunting(null);
                setKabar("");
                setGalatHapus("");
                setHapus(m.id);
              }}
              aria-label={`Hapus ${m.nama}`}
              className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-destructive underline underline-offset-4"
            >
              Hapus
            </button>
          </div>
        </div>

        {hapus === m.id && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-destructive/40 bg-destructive/5 p-4"
          >
            {alasanTolak ? (
              <>
                <p>{alasanTolak}</p>
                <button
                  type="button"
                  onClick={tutupHapus}
                  className="mt-2 inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium"
                >
                  Mengerti
                </button>
              </>
            ) : (
              <>
                <p>
                  Hapus <strong>{m.nama}</strong>? Mapel ini tidak lagi muncul
                  di katalog dan jadwal.
                </p>
                {galatHapus && (
                  <p className="mt-2 font-medium text-destructive">
                    {galatHapus}
                  </p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => hapusMapel(m)}
                    disabled={menghapus}
                    className="inline-flex min-h-11 items-center rounded-lg bg-destructive px-4 font-semibold text-white disabled:opacity-60"
                  >
                    {menghapus ? "Menghapus…" : "Ya, hapus"}
                  </button>
                  <button
                    type="button"
                    onClick={tutupHapus}
                    disabled={menghapus}
                    className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium"
                  >
                    Batal
                  </button>
                </div>
              </>
            )}
          </div>
        )}

        {sedangUbah && formUntuk(sunting)}
      </div>
    );
  };

  return (
    <div className="mt-6">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => bukaForm({ jenis: "tambah", indukId: "" })}
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-5 font-semibold text-primary-foreground hover:bg-primary/90"
        >
          Tambah mapel
        </button>
        <p className="text-sm text-muted-foreground">
          {utama.length} mapel utama · {mapel.length - utama.length} sub-mapel
        </p>
      </div>
      <p
        role="status"
        aria-live="polite"
        className="mt-3 font-medium text-primary empty:hidden"
      >
        {kabar}
      </p>
      {sunting?.jenis === "tambah" && sunting.indukId === "" && (
        <div className="mt-4 rounded-xl border bg-card p-4 sm:p-6">
          {formUntuk(sunting)}
        </div>
      )}

      {utama.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed p-5 text-muted-foreground">
          Belum ada mapel. Tekan &ldquo;Tambah mapel&rdquo; untuk membuat mapel
          pertama, lalu tambahkan sub-mapelnya bila perlu.
        </p>
      ) : (
        <ul className="mt-6 space-y-4">
          {utama.map((m) => (
            <li key={m.id} className="rounded-xl border bg-card">
              {baris(m, false)}
              {subDari(m.id).length > 0 && (
                <ul aria-label={`Sub-mapel ${m.nama}`} className="mx-4 sm:mx-6">
                  {subDari(m.id).map((s) => (
                    <li key={s.id}>{baris(s, true)}</li>
                  ))}
                </ul>
              )}
              <div className="border-t px-4 py-2 sm:px-6">
                {sunting?.jenis === "tambah" && sunting.indukId === m.id ? (
                  formUntuk(sunting)
                ) : (
                  <button
                    type="button"
                    onClick={() => bukaForm({ jenis: "tambah", indukId: m.id })}
                    className="inline-flex min-h-11 items-center text-sm font-medium text-primary underline underline-offset-4"
                  >
                    Tambah sub-mapel {m.nama}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function FormMapel({
  sunting,
  mapel,
  onSelesai,
  onBatal,
}: {
  sunting: NonNullable<Sunting>;
  mapel: MapelAdminDb[];
  onSelesai: (pesan: string) => void;
  onBatal: () => void;
}) {
  const lama =
    sunting.jenis === "ubah"
      ? mapel.find((m) => m.id === sunting.id)
      : undefined;
  const punyaSub = lama
    ? lama.jumlahSub > 0 || mapel.some((m) => m.indukId === lama.id)
    : false;
  // Pilihan induk: hanya mapel utama, dan bukan mapel itu sendiri.
  const pilihanInduk = mapel.filter((m) => !m.indukId && m.id !== lama?.id);
  const [galatUmum, setGalatUmum] = useState("");

  const {
    register,
    control,
    handleSubmit,
    setError,
    setFocus,
    formState: { errors, isSubmitting },
  } = useForm<DataMapel>({
    resolver: zodResolver(skemaMapel),
    defaultValues: lama
      ? {
          nama: lama.nama,
          indukId: lama.indukId ?? "",
          deskripsi: lama.deskripsi,
          ikon: lama.ikon,
        }
      : {
          nama: "",
          indukId: sunting.jenis === "tambah" ? sunting.indukId : "",
          deskripsi: "",
          ikon: "",
        },
  });
  const deskripsi = useWatch({ control, name: "deskripsi" }) ?? "";

  useEffect(() => {
    setFocus("nama");
  }, [setFocus]);

  const kirim = async (d: DataMapel) => {
    setGalatUmum("");
    // Periksa cepat di browser; server tetap memeriksa ulang.
    if (mapel.some((m) => m.id !== lama?.id && samaNama(m.nama, d.nama))) {
      setError(
        "nama",
        { message: "Nama mapel ini sudah ada." },
        { shouldFocus: true },
      );
      return;
    }
    const hasil = lama
      ? await kirimApi(
          `/api/admin/mapel/${encodeURIComponent(lama.id)}`,
          "PATCH",
          d,
        )
      : await kirimApi("/api/admin/mapel", "POST", d);
    if (hasil.ok) {
      onSelesai(
        lama
          ? `${d.nama.trim()} diperbarui.`
          : `${d.nama.trim()} ditambahkan${d.indukId ? " sebagai sub-mapel" : ""}.`,
      );
      return;
    }
    // Galat per isian (mis. nama sudah ada, induk tidak sah) tampil di bawah isiannya.
    const rincian = hasil.galat?.rincian ?? {};
    let fokus = true;
    for (const kolom of ["nama", "indukId", "deskripsi", "ikon"] as const) {
      const pesan = rincian[kolom]?.[0];
      if (!pesan) continue;
      setError(kolom, { message: pesan }, { shouldFocus: fokus });
      fokus = false;
    }
    if (fokus || hasil.galat?.kode === "induk_tidak_valid") {
      setGalatUmum(hasil.pesan);
    }
  };

  const judul = lama
    ? `Ubah ${lama.nama}`
    : sunting.jenis === "tambah" && sunting.indukId
      ? "Sub-mapel baru"
      : "Mapel baru";

  return (
    <form
      noValidate
      onSubmit={handleSubmit(kirim)}
      onKeyDown={(e) => {
        if (e.key === "Escape") onBatal();
      }}
      aria-label={judul}
      className="mt-3 space-y-4 rounded-lg border border-primary/40 bg-background p-4"
    >
      <p className="font-semibold">{judul}</p>
      <Isian label="Nama mapel" wajib galat={errors.nama?.message}>
        {(p) => (
          <input
            {...p}
            {...register("nama")}
            autoComplete="off"
            className={kelasInput}
          />
        )}
      </Isian>
      <Isian
        label="Letak"
        keterangan={
          punyaSub
            ? "Mapel ini punya sub-mapel, jadi tetap sebagai mapel utama."
            : "Sub-mapel tampil di bawah mapel utamanya di katalog dan filter jadwal."
        }
        galat={errors.indukId?.message}
      >
        {(p) => (
          <select {...p} {...register("indukId")} className={kelasInput}>
            <option value="">Mapel utama</option>
            {!punyaSub &&
              pilihanInduk.map((m) => (
                <option key={m.id} value={m.id}>
                  Sub-mapel dari {m.nama}
                </option>
              ))}
          </select>
        )}
      </Isian>
      <Isian
        label="Deskripsi"
        wajib
        keterangan={`Tampil di kartu katalog. ${deskripsi.length}/200 huruf.`}
        galat={errors.deskripsi?.message}
      >
        {(p) => (
          <Textarea
            {...p}
            {...register("deskripsi")}
            rows={2}
            className="text-base md:text-base"
          />
        )}
      </Isian>
      <Isian
        label="Nama Arab (penanda kartu)"
        keterangan="Boleh dikosongkan, mis. الفقه untuk Fiqh."
        galat={errors.ikon?.message}
      >
        {(p) => (
          <input
            {...p}
            {...register("ikon")}
            lang="ar"
            dir="auto"
            className={kelasInput}
          />
        )}
      </Isian>
      {galatUmum && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 font-medium text-destructive"
        >
          {galatUmum}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
        >
          {isSubmitting ? "Menyimpan…" : lama ? "Simpan perubahan" : "Tambah"}
        </button>
        <button
          type="button"
          onClick={onBatal}
          className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium"
        >
          Batal
        </button>
      </div>
    </form>
  );
}
