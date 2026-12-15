"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { formatRupiah } from "@/lib/format";
import { LabelStatus } from "./label-status";
import { PersetujuanKirim } from "./persetujuan-kirim";
import {
  kirimPendaftaran,
  perkiraanTransport,
  type PendaftaranTerkirim,
  type PerkiraanTransport,
} from "@/lib/pendaftaran";
import {
  BATAS_CATATAN,
  skemaPendaftaran,
  type DataPendaftaran,
} from "@/lib/validasi/pendaftaran";

// Kalimat siap pakai supaya murid (banyak yang lanjut usia) tidak harus mengetik dari nol.
const saranCatatan = [
  "Saya baru mulai belajar.",
  "Saya sudah pernah belajar sebelumnya.",
  "Saya ingin fokus memperbaiki bacaan.",
  "Mohon kabari lewat WhatsApp.",
];

// tamu: belum masuk; bukan_murid: masuk sebagai ustad/admin.
export type AkunPendaftar = "tamu" | "murid" | "bukan_murid";

// Perkiraan transport untuk kelas di rumah, dari titik rumah yang tersimpan di profil murid.
type StatusTransport =
  | { t: "memuat" }
  | { t: "siap"; data: PerkiraanTransport }
  | { t: "galat"; kode: string; pesan: string };

type Props = {
  kelasId: string;
  ustadId: string;
  mapelId: string;
  akun: AkunPendaftar;
  // Pendaftaran aktif murid ini di kelas ini (dibaca server), bila ada.
  sudahAda: PendaftaranTerkirim | null;
  judulKelas: string;
  tarifPerSesi: number | null;
  diRumah: boolean;
  // Baris rincian kelas untuk layar "periksa lagi" (jadwal, ustad, dst.).
  ringkasan: { label: string; nilai: string }[];
};

export function FormPendaftaran({
  kelasId,
  ustadId,
  mapelId,
  akun,
  sudahAda,
  judulKelas,
  tarifPerSesi: tarifAwal,
  diRumah,
  ringkasan,
}: Props) {
  const router = useRouter();
  const [hasil, setHasil] = useState<PendaftaranTerkirim | null>(null);
  // Tarif dan transport yang ditampilkan dan disetujui murid; diperbarui bila server
  // menjawab biaya_berubah.
  const [tarifPerSesi, setTarifPerSesi] = useState(tarifAwal);
  const [transport, setTransport] = useState<StatusTransport>({ t: "memuat" });
  const [biayaBerubah, setBiayaBerubah] = useState(false);
  const [galatKirim, setGalatKirim] = useState<string | null>(null);
  // Data yang sudah lolos validasi dan menunggu dikonfirmasi murid sebelum dikirim.
  const [diperiksa, setDiperiksa] = useState<DataPendaftaran | null>(null);
  const [mengirim, setMengirim] = useState(false);
  // Penjaga klik ganda: state baru berlaku setelah render, ref langsung berlaku.
  const sedangKirim = useRef(false);

  useEffect(() => {
    if (!diRumah || akun !== "murid") return;
    let batal = false;
    perkiraanTransport(ustadId, mapelId).then((h) => {
      if (batal) return;
      setTransport(
        h.ok
          ? { t: "siap", data: h.data }
          : { t: "galat", kode: h.galat.kode, pesan: h.galat.pesan },
      );
    });
    return () => {
      batal = true;
    };
  }, [diRumah, akun, ustadId, mapelId]);

  const biayaTransport =
    diRumah && transport.t === "siap" ? transport.data.biaya : null;
  // Kelas di rumah baru bisa dikirim setelah biaya transportnya diketahui.
  const biayaSiap =
    tarifPerSesi !== null && (!diRumah || transport.t === "siap");

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<DataPendaftaran>({
    resolver: zodResolver(skemaPendaftaran),
    defaultValues: { kelasId, catatan: "" },
  });

  const nilaiCatatan = useWatch({ control, name: "catatan" }) ?? "";
  const panjangCatatan = nilaiCatatan.length;
  const setuju = useWatch({ control, name: "setujuBiaya" }) === true;

  function tambahSaran(kalimat: string) {
    const sekarang = nilaiCatatan.trimEnd();
    setValue("catatan", sekarang ? `${sekarang} ${kalimat}` : kalimat, {
      shouldDirty: true,
      shouldValidate: true,
    });
  }

  function periksa(data: DataPendaftaran) {
    if (!biayaSiap) return;
    setGalatKirim(null);
    setBiayaBerubah(false);
    setDiperiksa(data);
  }

  async function kirim() {
    if (!diperiksa || sedangKirim.current || tarifPerSesi === null) return;
    sedangKirim.current = true;
    setGalatKirim(null);
    setMengirim(true);
    try {
      const h = await kirimPendaftaran({
        kelasId: diperiksa.kelasId,
        catatan: diperiksa.catatan,
        biayaDisetujui: { tarifKelas: tarifPerSesi, transport: biayaTransport },
      });
      if (h.ok) {
        setHasil(h.data);
        // Jumlah kursi dan status di halaman ikut diperbarui dari server.
        router.refresh();
        return;
      }
      if (h.galat.kode === "biaya_berubah" && h.biayaTerkini) {
        // Murid harus melihat dan menyetujui biaya terbaru sebelum mengirim lagi.
        setTarifPerSesi(h.biayaTerkini.tarifKelas);
        if (h.biayaTerkini.transport) {
          setTransport({ t: "siap", data: h.biayaTerkini.transport });
        }
        setValue("setujuBiaya", false as never);
        setBiayaBerubah(true);
        setDiperiksa(null);
        return;
      }
      if (h.galat.kode === "duplikat") {
        setDiperiksa(null);
        router.refresh();
      }
      setGalatKirim(h.galat.pesan);
    } finally {
      sedangKirim.current = false;
      setMengirim(false);
    }
  }

  if (akun !== "murid") {
    return (
      <div className="rounded-xl border bg-card p-6">
        <h2 className="text-2xl font-semibold">
          {akun === "tamu"
            ? "Masuk dulu untuk mendaftar"
            : "Pendaftaran kelas hanya untuk akun murid"}
        </h2>
        <p className="mt-2 text-muted-foreground">
          {akun === "tamu"
            ? "Pendaftaran tersimpan di akun murid Anda, agar statusnya bisa dipantau di Kelas Saya."
            : "Anda masuk sebagai ustad atau admin. Keluar lalu masuk dengan akun murid untuk mendaftar."}
        </p>
        {akun === "tamu" && (
          <Link
            href={`/masuk?ke=${encodeURIComponent(`/kelas/${kelasId}/daftar`)}`}
            className="mt-5 inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Masuk untuk mendaftar
          </Link>
        )}
      </div>
    );
  }

  const terdaftar = hasil ?? sudahAda;
  if (terdaftar) {
    return (
      <div
        role="status"
        className="rounded-xl border border-primary/40 bg-secondary p-6"
      >
        <h2 className="text-2xl font-semibold text-primary">
          {hasil ? "Pendaftaran terkirim" : "Anda sudah mendaftar di kelas ini"}
        </h2>
        <p className="mt-2 text-lg">
          {hasil ? "Anda mendaftar di " : "Pendaftaran Anda di "}
          <strong>{judulKelas}</strong>
          {hasil ? "." : ` dikirim ${formatWaktuKirim(terdaftar.dibuatPada)}.`}
        </p>
        {terdaftar.catatan && (
          <div className="mt-4">
            <p className="text-sm text-muted-foreground">
              Catatan Anda untuk ustad:
            </p>
            <blockquote className="mt-1 border-l-2 border-primary/40 pl-3 whitespace-pre-line">
              {terdaftar.catatan}
            </blockquote>
          </div>
        )}
        <p className="mt-4">
          Status: <LabelStatus status={terdaftar.status} />
        </p>
        {!hasil && (
          <p className="mt-2 text-sm text-muted-foreground">
            Satu murid hanya bisa mendaftar sekali di setiap kelas.
          </p>
        )}
        <p className="mt-4 text-muted-foreground">
          Admin atau ustad akan memeriksa pendaftaran Anda.
          {diRumah
            ? " Setelah disetujui, jadwal pertemuan dan rincian biaya akan dikabarkan."
            : " Setelah disetujui, tautan meeting akan diberikan kepada Anda."}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/kelas-saya"
            className="inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground hover:bg-primary/90"
          >
            Buka Kelas Saya
          </Link>
          <Link
            href="/jadwal"
            className="inline-flex min-h-11 items-center rounded-lg border bg-card px-4 font-medium hover:border-primary hover:text-primary"
          >
            Lihat kelas lain
          </Link>
        </div>
      </div>
    );
  }

  if (diperiksa) {
    return (
      <KonfirmasiPendaftaran
        judulKelas={judulKelas}
        ringkasan={ringkasan}
        catatan={diperiksa.catatan}
        tarifPerSesi={tarifPerSesi}
        diRumah={diRumah}
        biayaTransport={biayaTransport}
        mengirim={mengirim}
        galat={galatKirim}
        onKirim={kirim}
        onUbah={() => setDiperiksa(null)}
      />
    );
  }

  return (
    <form onSubmit={handleSubmit(periksa)} noValidate className="space-y-6">
      <input type="hidden" {...register("kelasId")} />

      <div className="space-y-2">
        <Label htmlFor="catatan" className="text-base">
          Catatan untuk ustad{" "}
          <span className="font-normal text-muted-foreground">
            (boleh dikosongkan)
          </span>
        </Label>
        <p id="catatan-bantuan" className="text-sm text-muted-foreground">
          Hanya dibaca ustad dan admin. Tulis kemampuan atau permintaan Anda.
        </p>
        <Textarea
          id="catatan"
          rows={4}
          placeholder="Misalnya: saya baru mulai belajar, atau ingin fokus memperbaiki makhraj huruf."
          aria-invalid={errors.catatan ? true : undefined}
          aria-describedby="catatan-bantuan catatan-info"
          className="min-h-28 bg-card text-base md:text-base"
          {...register("catatan")}
        />
        <div
          role="group"
          aria-label="Tambahkan kalimat ke catatan"
          className="flex flex-wrap gap-2"
        >
          {saranCatatan.map((kalimat) => {
            const sudahAda = nilaiCatatan.includes(kalimat);
            return (
              <button
                key={kalimat}
                type="button"
                onClick={() => tambahSaran(kalimat)}
                disabled={sudahAda}
                className="min-h-11 rounded-lg border bg-card px-3 text-left text-sm hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:border-primary/40 disabled:bg-secondary disabled:text-secondary-foreground"
              >
                {sudahAda ? `✓ ${kalimat}` : `+ ${kalimat}`}
              </button>
            );
          })}
        </div>
        <div id="catatan-info" className="flex justify-between gap-4 text-sm">
          <span className="text-destructive">{errors.catatan?.message}</span>
          <span
            className={
              panjangCatatan > BATAS_CATATAN
                ? "text-destructive"
                : "text-muted-foreground"
            }
          >
            {panjangCatatan}/{BATAS_CATATAN}
          </span>
        </div>
      </div>

      {diRumah && <InfoTransport status={transport} />}
      {tarifPerSesi === null && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-destructive">
          Tarif kelas ini belum diatur, jadi belum bisa didaftari. Hubungi
          admin.
        </p>
      )}
      {biayaBerubah && (
        <p
          role="alert"
          className="rounded-lg border border-accent bg-accent/30 px-4 py-3"
        >
          Biaya kelas berubah sejak halaman ini dibuka. Periksa biaya terbaru di
          bawah, lalu centang persetujuan lagi.
        </p>
      )}
      {galatKirim && (
        <p
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-destructive"
        >
          {galatKirim}
        </p>
      )}

      <PersetujuanKirim
        setuju={setuju && biayaSiap}
        inputProps={register("setujuBiaya")}
        galat={errors.setujuBiaya?.message}
        teksTombol="Periksa pendaftaran"
        pernyataan={
          <>
            {tarifPerSesi !== null ? (
              <>
                Saya setuju dengan tarif{" "}
                <strong>{formatRupiah(tarifPerSesi)} per sesi</strong>
              </>
            ) : (
              <>Saya setuju dengan tarif kelas ini</>
            )}
            {diRumah &&
              (biayaTransport !== null ? (
                <>
                  {" "}
                  ditambah biaya transport{" "}
                  <strong>{formatRupiah(biayaTransport)}</strong>
                </>
              ) : (
                " ditambah biaya transport sesuai jarak"
              ))}
            , dan mengerti bahwa pendaftaran perlu disetujui dulu.
          </>
        }
      />
    </form>
  );
}

function KonfirmasiPendaftaran({
  judulKelas,
  ringkasan,
  catatan,
  tarifPerSesi,
  diRumah,
  biayaTransport,
  mengirim,
  galat,
  onKirim,
  onUbah,
}: {
  judulKelas: string;
  ringkasan: { label: string; nilai: string }[];
  catatan: string;
  tarifPerSesi: number | null;
  diRumah: boolean;
  biayaTransport: number | null;
  mengirim: boolean;
  galat: string | null;
  onKirim: () => void;
  onUbah: () => void;
}) {
  const judulRef = useRef<HTMLHeadingElement>(null);

  // Pembaca layar dan pengguna keyboard langsung diarahkan ke langkah baru.
  useEffect(() => {
    judulRef.current?.focus();
  }, []);

  return (
    <div className="rounded-xl border bg-card p-5 sm:p-6">
      <h2
        ref={judulRef}
        tabIndex={-1}
        className="text-2xl font-semibold outline-none"
      >
        Periksa lagi sebelum dikirim
      </h2>
      <p className="mt-1 text-muted-foreground">
        Pastikan kelas dan jadwalnya sudah benar.
      </p>

      <dl className="mt-5 divide-y border-y">
        <BarisKonfirmasi label="Kelas" nilai={judulKelas} tebal />
        {ringkasan.map((r) => (
          <BarisKonfirmasi key={r.label} {...r} />
        ))}
        <BarisKonfirmasi
          label="Biaya"
          nilai={
            (tarifPerSesi !== null
              ? `${formatRupiah(tarifPerSesi)} per sesi`
              : "Sesuai tarif kelas") +
            (diRumah
              ? biayaTransport !== null
                ? `, ditambah transport ${formatRupiah(biayaTransport)}`
                : ", ditambah biaya transport sesuai jarak"
              : "")
          }
          tebal
        />
        <BarisKonfirmasi
          label="Catatan"
          nilai={catatan.trim() || "Tidak ada catatan"}
        />
      </dl>

      <p className="mt-5 text-sm text-muted-foreground">
        Setelah dikirim, status pendaftaran menjadi &ldquo;Menunggu
        persetujuan&rdquo; sampai admin atau ustad memeriksanya.
      </p>

      {galat && (
        <p
          role="alert"
          className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-destructive"
        >
          {galat}
        </p>
      )}

      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onUbah}
          disabled={mengirim}
          className="inline-flex min-h-12 items-center justify-center rounded-lg border bg-card px-5 font-medium hover:border-primary hover:text-primary focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60"
        >
          Ubah
        </button>
        <button
          type="button"
          onClick={onKirim}
          disabled={mengirim}
          className="inline-flex min-h-12 items-center justify-center rounded-lg bg-primary px-6 text-lg font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-70"
        >
          {mengirim ? "Mengirim…" : "Ya, kirim pendaftaran"}
        </button>
      </div>
    </div>
  );
}

function BarisKonfirmasi({
  label,
  nilai,
  tebal = false,
}: {
  label: string;
  nilai: string;
  tebal?: boolean;
}) {
  return (
    <div className="grid grid-cols-[6.5rem_1fr] gap-3 py-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={tebal ? "font-semibold" : undefined}>{nilai}</dd>
    </div>
  );
}

const waktuKirim = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Jakarta",
});

function formatWaktuKirim(iso: string) {
  return `${waktuKirim.format(new Date(iso))} WIB`;
}

function InfoTransport({ status }: { status: StatusTransport }) {
  if (status.t === "memuat") {
    return (
      <p role="status" className="rounded-lg bg-muted px-4 py-3 text-sm">
        Menghitung biaya transport dari lokasi ustad ke rumah Anda…
      </p>
    );
  }
  if (status.t === "galat") {
    return (
      <p
        role="alert"
        className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-destructive"
      >
        {status.kode === "lokasi_rumah_kosong" ? (
          <>
            Lokasi rumah Anda belum tersimpan, jadi biaya transport belum bisa
            dihitung.{" "}
            <Link
              href="/kelas-saya/lokasi-rumah"
              className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4"
            >
              Tandai lokasi rumah
            </Link>
            , lalu kembali ke halaman ini.
          </>
        ) : (
          status.pesan
        )}
      </p>
    );
  }
  const { jarakKm, tarifPerKm, biaya } = status.data;
  return (
    <p className="rounded-lg bg-secondary px-4 py-3 text-sm">
      Biaya transport: <strong>{formatRupiah(biaya)}</strong> per pertemuan (
      {jarakKm.toLocaleString("id-ID", { maximumFractionDigits: 1 })} km ×{" "}
      {formatRupiah(tarifPerKm)} per km, jarak garis lurus dari lokasi ustad ke
      rumah Anda).
    </p>
  );
}
