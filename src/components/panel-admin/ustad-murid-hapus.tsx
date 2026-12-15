"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { kirimAdmin } from "./ustad-murid-kirim";

// Hapus permanen data ustad/murid dari halaman ubah, dengan konfirmasi di tempat. API menolak
// (409) bila data sudah pernah dipakai; pesannya ditampilkan apa adanya.
export function BagianHapusData({
  url,
  nama,
  jenis,
  syarat,
  kembaliKe,
}: {
  url: string;
  nama: string;
  jenis: "ustad" | "murid";
  syarat: string;
  kembaliKe: string;
}) {
  const router = useRouter();
  const [tanya, setTanya] = useState(false);
  const [menghapus, setMenghapus] = useState(false);
  const [galat, setGalat] = useState("");
  const tombolUtama = useRef<HTMLButtonElement>(null);
  const tombolYa = useRef<HTMLButtonElement>(null);
  const pernahTanya = useRef(false);

  useEffect(() => {
    if (tanya) {
      pernahTanya.current = true;
      tombolYa.current?.focus();
    } else if (pernahTanya.current) {
      pernahTanya.current = false;
      tombolUtama.current?.focus();
    }
  }, [tanya]);

  const hapus = async () => {
    setMenghapus(true);
    setGalat("");
    const hasil = await kirimAdmin(url, "DELETE");
    if (!hasil.ok) {
      setMenghapus(false);
      setGalat(hasil.pesan);
      setTanya(false);
      return;
    }
    router.push(kembaliKe);
    router.refresh();
  };

  return (
    <section
      aria-labelledby="judul-hapus-data"
      className="mt-10 rounded-xl border border-destructive/30 p-4 sm:p-6"
    >
      <h2 id="judul-hapus-data" className="font-sans text-xl font-semibold">
        Hapus data {jenis}
      </h2>
      <p className="mt-2 text-muted-foreground">{syarat}</p>

      {galat && (
        <p
          role="alert"
          className="mt-3 rounded-lg bg-destructive/10 px-4 py-3 text-destructive"
        >
          {galat}
        </p>
      )}

      {tanya ? (
        <div
          role="alert"
          className="mt-4 rounded-lg border border-destructive/40 bg-destructive/5 p-4"
        >
          <p>
            Hapus <strong>{nama}</strong> beserta akun masuknya? Tindakan ini
            tidak bisa dibatalkan.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              ref={tombolYa}
              type="button"
              onClick={hapus}
              disabled={menghapus}
              className="inline-flex min-h-11 items-center rounded-lg bg-destructive px-4 font-semibold text-white disabled:opacity-70"
            >
              {menghapus ? "Menghapus…" : "Ya, hapus permanen"}
            </button>
            <button
              type="button"
              onClick={() => setTanya(false)}
              disabled={menghapus}
              className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium"
            >
              Batal
            </button>
          </div>
        </div>
      ) : (
        <button
          ref={tombolUtama}
          type="button"
          onClick={() => {
            setGalat("");
            setTanya(true);
          }}
          className="mt-4 inline-flex min-h-11 items-center rounded-lg border border-destructive/50 bg-card px-4 font-medium text-destructive hover:bg-destructive/5"
        >
          Hapus {jenis} ini
        </button>
      )}
    </section>
  );
}
