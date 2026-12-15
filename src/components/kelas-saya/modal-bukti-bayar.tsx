"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatRupiah } from "@/lib/format";
import {
  kirimBuktiBayar,
  labelJenisTagihan,
  type Tagihan,
} from "@/lib/pendaftaran";
import {
  acceptBukti,
  formatUkuran,
  MAKS_CATATAN_BUKTI,
  periksaBuktiBayar,
  skemaCatatanBukti,
} from "@/lib/validasi/bukti-bayar";

// Tombol "Unggah bukti bayar" + modal untuk satu tagihan yang belum dibayar. Memakai <dialog>
// bawaan browser: fokus terkunci di dalam modal, Esc menutup, dan fokus kembali ke tombol.
// Bukti dikirim ke POST /api/pembayaran/:id/bukti; status tagihan lalu menjadi Menunggu
// verifikasi dan data halaman dimuat ulang dari server.
export function ModalBuktiBayar({
  pendaftaranId,
  judulKelas,
  tagihan,
}: {
  pendaftaranId: string;
  judulKelas: string;
  tagihan: Tagihan;
}) {
  const id = useId();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const inputBerkas = useRef<HTMLInputElement>(null);
  const [berkas, setBerkas] = useState<File | null>(null);
  const [pratinjau, setPratinjau] = useState<string | null>(null);
  const [catatan, setCatatan] = useState("");
  const [galatBerkas, setGalatBerkas] = useState<string | null>(null);
  const [galatCatatan, setGalatCatatan] = useState<string | null>(null);
  const [galatKirim, setGalatKirim] = useState<string | null>(null);
  const [mengirim, setMengirim] = useState(false);

  // Object URL pratinjau dibuat saat berkas dipilih dan dilepas saat diganti atau komponen
  // dilepas, supaya memori browser tidak bocor.
  const urlPratinjau = useRef<string | null>(null);
  function gantiPratinjau(f: File | null) {
    if (urlPratinjau.current) URL.revokeObjectURL(urlPratinjau.current);
    urlPratinjau.current =
      f && f.type.startsWith("image/") ? URL.createObjectURL(f) : null;
    setPratinjau(urlPratinjau.current);
  }
  useEffect(
    () => () => {
      if (urlPratinjau.current) URL.revokeObjectURL(urlPratinjau.current);
    },
    [],
  );

  function buka() {
    setBerkas(null);
    gantiPratinjau(null);
    setCatatan("");
    setGalatBerkas(null);
    setGalatCatatan(null);
    setGalatKirim(null);
    if (inputBerkas.current) inputBerkas.current.value = "";
    dialog.current?.showModal();
  }

  function tutup() {
    if (!mengirim) dialog.current?.close();
  }

  function pilihBerkas(f: File | null) {
    setBerkas(f);
    gantiPratinjau(f && !periksaBuktiBayar(f) ? f : null);
    setGalatKirim(null);
    setGalatBerkas(f ? periksaBuktiBayar(f) : null);
  }

  async function kirim(e: React.FormEvent) {
    e.preventDefault();
    const gBerkas = periksaBuktiBayar(berkas);
    const hasilCatatan = skemaCatatanBukti.safeParse(catatan);
    setGalatBerkas(gBerkas);
    setGalatCatatan(
      hasilCatatan.success ? null : hasilCatatan.error.issues[0].message,
    );
    if (gBerkas) {
      inputBerkas.current?.focus();
      return;
    }
    if (!hasilCatatan.success || !berkas) return;

    setMengirim(true);
    setGalatKirim(null);
    try {
      const hasil = await kirimBuktiBayar({
        pembayaranId: tagihan.id,
        berkas,
        catatan: hasilCatatan.data,
      });
      if (!hasil.ok) {
        setGalatKirim(hasil.galat.pesan);
        if (hasil.galat.kode === "sudah_dibayar") router.refresh();
        return;
      }
      dialog.current?.close();
      // Muat ulang data Kelas Saya dari server agar status tagihan berubah.
      router.refresh();
      // Tombol unggah hilang karena status tagihan berubah; pindahkan fokus ke bagian
      // Pembayaran kartu ini agar pengguna keyboard dan pembaca layar tidak kehilangan posisi.
      requestAnimationFrame(() =>
        document.getElementById(`pembayaran-${pendaftaranId}`)?.focus(),
      );
    } finally {
      setMengirim(false);
    }
  }

  const sisaCatatan = MAKS_CATATAN_BUKTI - catatan.trim().length;

  return (
    <>
      <button
        type="button"
        onClick={buka}
        className="min-h-11 rounded-lg border border-primary px-3 text-sm font-semibold text-primary hover:bg-primary hover:text-primary-foreground sm:min-h-9"
      >
        Unggah bukti bayar
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={`${id}-judul`}
        aria-describedby={`${id}-ket`}
        onCancel={(e) => {
          if (mengirim) e.preventDefault();
        }}
        onClick={(e) => {
          // Klik di luar kotak modal (pada backdrop) menutupnya.
          if (e.target === dialog.current) tutup();
        }}
        className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-xl border bg-card p-0 text-foreground shadow-lg backdrop:bg-foreground/40"
      >
        <form onSubmit={kirim} noValidate className="space-y-5 p-5 sm:p-6">
          <div>
            <h2 id={`${id}-judul`} className="text-xl font-semibold">
              Unggah bukti bayar
            </h2>
            <p id={`${id}-ket`} className="mt-1 text-sm text-muted-foreground">
              {judulKelas} · {labelJenisTagihan[tagihan.jenis]}{" "}
              <strong className="text-foreground tabular-nums">
                {formatRupiah(tagihan.jumlah)}
              </strong>
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${id}-berkas`} className="text-base">
              Foto atau PDF bukti transfer
            </Label>
            <input
              ref={inputBerkas}
              id={`${id}-berkas`}
              type="file"
              accept={acceptBukti}
              disabled={mengirim}
              onChange={(e) => pilihBerkas(e.target.files?.[0] ?? null)}
              aria-invalid={galatBerkas ? true : undefined}
              aria-describedby={`${id}-berkas-bantuan${galatBerkas ? ` ${id}-berkas-galat` : ""}`}
              className="block w-full min-h-11 rounded-lg border bg-background text-sm file:mr-3 file:min-h-11 file:border-0 file:border-r file:bg-secondary file:px-3 file:font-medium aria-invalid:border-destructive"
            />
            <p
              id={`${id}-berkas-bantuan`}
              className="text-sm text-muted-foreground"
            >
              JPG, PNG, WEBP, atau PDF, maksimal 2 MB. Pastikan nominal dan
              tanggal transfer terbaca.
            </p>
            {galatBerkas && (
              <p id={`${id}-berkas-galat`} className="text-sm text-destructive">
                {galatBerkas}
              </p>
            )}
            {berkas && !galatBerkas && (
              <div className="flex items-center gap-3 rounded-lg bg-secondary/60 p-3 text-sm">
                {pratinjau ? (
                  // eslint-disable-next-line @next/next/no-img-element -- pratinjau object URL lokal
                  <img
                    src={pratinjau}
                    alt="Pratinjau bukti transfer"
                    width={64}
                    height={64}
                    className="size-16 shrink-0 rounded-md object-cover"
                  />
                ) : (
                  <span className="flex size-16 shrink-0 items-center justify-center rounded-md border bg-card font-semibold text-muted-foreground">
                    PDF
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block truncate font-medium">
                    {berkas.name}
                  </span>
                  <span className="text-muted-foreground">
                    {formatUkuran(berkas.size)}
                  </span>
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor={`${id}-catatan`} className="text-base">
              Catatan untuk admin{" "}
              <span className="font-normal text-muted-foreground">
                (opsional)
              </span>
            </Label>
            <Textarea
              id={`${id}-catatan`}
              value={catatan}
              disabled={mengirim}
              onChange={(e) => {
                setCatatan(e.target.value);
                if (galatCatatan) setGalatCatatan(null);
              }}
              rows={2}
              placeholder="Mis. transfer dari rekening atas nama orang tua"
              aria-invalid={galatCatatan ? true : undefined}
              aria-describedby={`${id}-catatan-info`}
            />
            <p
              id={`${id}-catatan-info`}
              className={
                galatCatatan || sisaCatatan < 0
                  ? "text-sm text-destructive"
                  : "text-sm text-muted-foreground"
              }
            >
              {galatCatatan ??
                (sisaCatatan >= 0
                  ? `Sisa ${sisaCatatan} karakter.`
                  : `Kelebihan ${-sisaCatatan} karakter.`)}
            </p>
          </div>

          {galatKirim && (
            <p
              role="alert"
              className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {galatKirim}
            </p>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={tutup}
              disabled={mengirim}
              className="min-h-11 rounded-lg border px-4 font-medium hover:border-primary hover:text-primary disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={mengirim}
              className="min-h-11 rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {mengirim ? "Mengirim…" : "Kirim bukti"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
