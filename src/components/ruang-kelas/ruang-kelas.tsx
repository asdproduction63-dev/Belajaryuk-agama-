"use client";

import type {
  IAgoraRTCClient,
  IAgoraRTCRemoteUser,
  ICameraVideoTrack,
  ILocalVideoTrack,
  IMicrophoneAudioTrack,
  IRemoteVideoTrack,
} from "agora-rtc-sdk-ng";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { formatJadwal } from "@/lib/format";
import { cn } from "@/lib/utils";

type Peserta = { uid: number; nama: string; peran: "ustad" | "murid" };

type IzinRuang = {
  appId: string;
  channel: string;
  token: string;
  uid: number;
  peran: "ustad" | "murid" | "admin";
  judul: string;
  mapel: string;
  bukaPada: number;
  selesaiPada: number;
  peserta: Peserta[];
};

type Galat = { kode: string; pesan: string; bukaPada?: number };

type Tahap =
  | { t: "memuat" }
  | { t: "galat"; galat: Galat }
  | { t: "siap"; izin: IzinRuang }
  | { t: "bergabung"; izin: IzinRuang }
  | { t: "di_ruang"; izin: IzinRuang }
  | { t: "keluar" };

type Remote = {
  uid: number;
  video: IRemoteVideoTrack | null;
  bersuara: boolean;
};

const tombol =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 font-semibold disabled:cursor-not-allowed disabled:opacity-60";

async function mintaIzin(kelasId: string): Promise<IzinRuang | Galat> {
  try {
    const r = await fetch(`/api/kelas/${encodeURIComponent(kelasId)}/ruang`, {
      method: "POST",
    });
    const isi = await r.json().catch(() => null);
    if (r.ok && isi?.data) return isi.data as IzinRuang;
    return {
      kode: isi?.error?.kode ?? `http_${r.status}`,
      pesan: isi?.error?.pesan ?? "Ruang kelas tidak bisa dibuka. Coba lagi.",
      bukaPada: isi?.error?.bukaPada,
    };
  } catch {
    return {
      kode: "jaringan",
      pesan:
        "Tidak tersambung ke server. Periksa koneksi internet lalu coba lagi.",
    };
  }
}

// Browser hanya memberi akses kamera dan mikrofon di halaman HTTPS atau localhost. Dibuka
// lewat http dengan alamat lain (mis. IP jaringan saat uji di HP), getUserMedia tidak ada.
const tanpaLangganan = () => () => {};
function useKameraTersedia() {
  return useSyncExternalStore(
    tanpaLangganan,
    () => !!navigator.mediaDevices?.getUserMedia,
    () => true,
  );
}

const PESAN_TANPA_KAMERA =
  "Kamera dan mikrofon tidak tersedia di browser ini, biasanya karena situs dibuka tanpa HTTPS. Anda tetap bisa masuk untuk melihat dan mendengar kelas.";

// Pesan galat perangkat (kamera/mic) yang bisa dipahami murid dan ustad.
function pesanPerangkat(e: unknown, apa: "kamera" | "mikrofon" | "layar") {
  const teks =
    String((e as { code?: string; message?: string })?.code ?? "") +
    " " +
    String((e as { message?: string })?.message ?? "");
  if (/NOT_SUPPORTED|getUserMedia|getDisplayMedia/i.test(teks)) {
    return apa === "layar"
      ? "Berbagi layar tidak didukung di browser ini."
      : PESAN_TANPA_KAMERA;
  }
  if (/PERMISSION_DENIED|NotAllowed/i.test(teks)) {
    return apa === "layar"
      ? "Berbagi layar dibatalkan."
      : `Izin ${apa} ditolak browser. Izinkan lewat ikon gembok di samping alamat situs, lalu coba lagi.`;
  }
  if (/DEVICE_NOT_FOUND|NotFound/i.test(teks)) {
    return `${apa === "kamera" ? "Kamera" : "Mikrofon"} tidak ditemukan di perangkat ini.`;
  }
  if (/NotReadable|in use/i.test(teks)) {
    return `${apa === "kamera" ? "Kamera" : "Mikrofon"} sedang dipakai aplikasi lain. Tutup aplikasi itu lalu coba lagi.`;
  }
  return `Gagal menyalakan ${apa}. Coba lagi.`;
}

const jam = (ms: number) =>
  new Intl.DateTimeFormat("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(ms);

export function RuangKelas({ kelasId }: { kelasId: string }) {
  const [tahap, setTahap] = useState<Tahap>({ t: "memuat" });

  const muat = useCallback(async () => {
    const hasil = await mintaIzin(kelasId);
    setTahap(
      "token" in hasil
        ? { t: "siap", izin: hasil }
        : { t: "galat", galat: hasil },
    );
  }, [kelasId]);

  useEffect(() => {
    let batal = false;
    mintaIzin(kelasId).then((hasil) => {
      if (batal) return;
      setTahap(
        "token" in hasil
          ? { t: "siap", izin: hasil }
          : { t: "galat", galat: hasil },
      );
    });
    return () => {
      batal = true;
    };
  }, [kelasId]);

  if (tahap.t === "memuat") {
    return (
      <Bingkai>
        <p role="status" className="text-muted-foreground">
          Memeriksa izin masuk ruang kelas…
        </p>
      </Bingkai>
    );
  }
  if (tahap.t === "galat") {
    return <LayarGalat kelasId={kelasId} galat={tahap.galat} ulangi={muat} />;
  }
  if (tahap.t === "keluar") {
    return (
      <Bingkai>
        <h1 className="text-3xl font-semibold text-primary">
          Anda sudah keluar dari ruang kelas
        </h1>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setTahap({ t: "memuat" });
              void muat();
            }}
            className={cn(
              tombol,
              "bg-primary text-primary-foreground hover:bg-primary/90",
            )}
          >
            Masuk lagi
          </button>
          <Link
            href="/kelas-saya"
            className={cn(tombol, "border bg-card hover:border-primary")}
          >
            Ke Kelas Saya
          </Link>
        </div>
      </Bingkai>
    );
  }
  return (
    <Ruang
      izin={tahap.izin}
      tahap={tahap.t}
      setTahap={setTahap}
      perbaruiIzin={() => mintaIzin(kelasId)}
    />
  );
}

function Bingkai({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:px-6 sm:py-14">
      {children}
    </div>
  );
}

function LayarGalat({
  kelasId,
  galat,
  ulangi,
}: {
  kelasId: string;
  galat: Galat;
  ulangi: () => Promise<void>;
}) {
  const [mencoba, setMencoba] = useState(false);
  const judul =
    galat.kode === "belum_masuk"
      ? "Masuk dulu untuk membuka ruang kelas"
      : galat.kode === "belum_buka"
        ? "Ruang kelas belum dibuka"
        : galat.kode === "selesai"
          ? "Kelas sudah berakhir"
          : "Ruang kelas tidak bisa dibuka";
  return (
    <Bingkai>
      <h1 className="text-3xl font-semibold text-primary">{judul}</h1>
      <p className="mt-4 text-lg">
        {galat.kode === "belum_buka" && galat.bukaPada
          ? `Ruang terbuka mulai ${formatJadwal(new Date(galat.bukaPada).toISOString())}. Muat ulang halaman ini saat waktunya tiba.`
          : galat.pesan}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        {galat.kode === "belum_masuk" ? (
          <Link
            href={`/masuk?ke=${encodeURIComponent(`/kelas/${kelasId}/ruang`)}`}
            className={cn(
              tombol,
              "bg-primary text-primary-foreground hover:bg-primary/90",
            )}
          >
            Masuk
          </Link>
        ) : (
          ["belum_buka", "jaringan", "ruang_belum_siap", "http_500"].includes(
            galat.kode,
          ) && (
            <button
              type="button"
              disabled={mencoba}
              onClick={async () => {
                setMencoba(true);
                await ulangi();
                setMencoba(false);
              }}
              className={cn(
                tombol,
                "bg-primary text-primary-foreground hover:bg-primary/90",
              )}
            >
              {mencoba ? "Memeriksa…" : "Coba lagi"}
            </button>
          )
        )}
        <Link
          href="/kelas-saya"
          className={cn(tombol, "border bg-card hover:border-primary")}
        >
          Ke Kelas Saya
        </Link>
      </div>
    </Bingkai>
  );
}

function Ruang({
  izin,
  tahap,
  setTahap,
  perbaruiIzin,
}: {
  izin: IzinRuang;
  tahap: "siap" | "bergabung" | "di_ruang";
  setTahap: (t: Tahap) => void;
  perbaruiIzin: () => Promise<IzinRuang | Galat>;
}) {
  const klien = useRef<IAgoraRTCClient | null>(null);
  const mic = useRef<IMicrophoneAudioTrack | null>(null);
  const kamera = useRef<ICameraVideoTrack | null>(null);
  const layar = useRef<ILocalVideoTrack | null>(null);
  const [videoLokal, setVideoLokal] = useState<ILocalVideoTrack | null>(null);
  const kameraTersedia = useKameraTersedia();
  const [micPilih, setMicNyala] = useState(izin.peran === "ustad");
  const [kameraPilih, setKameraNyala] = useState(izin.peran === "ustad");
  // Tanpa akses perangkat, mic dan kamera selalu dianggap mati.
  const micNyala = kameraTersedia && micPilih;
  const kameraNyala = kameraTersedia && kameraPilih;
  const [berbagiLayar, setBerbagiLayar] = useState(false);
  const [remote, setRemote] = useState<Remote[]>([]);
  const [hadir, setHadir] = useState<number[]>([]);
  const [koneksi, setKoneksi] = useState<string>("CONNECTED");
  const [pesan, setPesan] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  const nama = useCallback(
    (uid: number) => {
      if (uid === izin.uid) return "Anda";
      return izin.peserta.find((p) => p.uid === uid)?.nama ?? "Pemantau";
    },
    [izin],
  );
  const peranUid = (uid: number) =>
    izin.peserta.find((p) => p.uid === uid)?.peran ?? null;

  const bersihkan = useCallback(async () => {
    for (const t of [mic.current, kamera.current, layar.current]) {
      t?.stop();
      t?.close();
    }
    mic.current = kamera.current = layar.current = null;
    const c = klien.current;
    klien.current = null;
    if (c) {
      c.removeAllListeners();
      await c.leave().catch(() => {});
    }
  }, []);

  // Keluar dari channel bila halaman ditutup atau berpindah.
  useEffect(() => {
    return () => {
      void bersihkan();
    };
  }, [bersihkan]);

  async function gabung() {
    setPesan(null);
    setTahap({ t: "bergabung", izin });
    try {
      const { default: AgoraRTC } = await import("agora-rtc-sdk-ng");
      AgoraRTC.setLogLevel(3);
      const c = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
      klien.current = c;

      const perbaruiRemote = (u: IAgoraRTCRemoteUser) =>
        setRemote((lama) => {
          const lain = lama.filter((r) => r.uid !== Number(u.uid));
          return [
            ...lain,
            {
              uid: Number(u.uid),
              video: u.videoTrack ?? null,
              bersuara: u.hasAudio,
            },
          ];
        });

      c.on("user-joined", (u) =>
        setHadir((h) =>
          h.includes(Number(u.uid)) ? h : [...h, Number(u.uid)],
        ),
      );
      c.on("user-left", (u) => {
        setHadir((h) => h.filter((x) => x !== Number(u.uid)));
        setRemote((r) => r.filter((x) => x.uid !== Number(u.uid)));
      });
      c.on("user-published", async (u, jenis) => {
        await c.subscribe(u, jenis);
        if (jenis === "audio") u.audioTrack?.play();
        perbaruiRemote(u);
      });
      c.on("user-unpublished", (u) => perbaruiRemote(u));
      c.on("connection-state-change", (s) => setKoneksi(s));
      c.on("token-privilege-will-expire", async () => {
        const baru = await perbaruiIzin();
        if ("token" in baru) await c.renewToken(baru.token);
      });

      await c.join(izin.appId, izin.channel, izin.token, izin.uid);

      const terbit: (IMicrophoneAudioTrack | ICameraVideoTrack)[] = [];
      if (micNyala) {
        try {
          mic.current = await AgoraRTC.createMicrophoneAudioTrack();
          terbit.push(mic.current);
        } catch (e) {
          setMicNyala(false);
          setPesan(pesanPerangkat(e, "mikrofon"));
        }
      }
      if (kameraNyala) {
        try {
          kamera.current = await AgoraRTC.createCameraVideoTrack();
          terbit.push(kamera.current);
          setVideoLokal(kamera.current);
        } catch (e) {
          setKameraNyala(false);
          setPesan(pesanPerangkat(e, "kamera"));
        }
      }
      if (terbit.length) await c.publish(terbit);
      setTahap({ t: "di_ruang", izin });
    } catch (e) {
      await bersihkan();
      const kode = String((e as { code?: string })?.code ?? "");
      setTahap({ t: "siap", izin });
      setPesan(
        /INVALID_TOKEN|TOKEN_EXPIRED|INVALID_VENDOR_KEY|CAN_NOT_GET_GATEWAY_SERVER/.test(
          kode,
        )
          ? "Ruang kelas ditolak server video. Kemungkinan kunci Agora di server belum benar. Hubungi admin."
          : "Gagal tersambung ke ruang kelas. Periksa koneksi internet lalu coba lagi.",
      );
    }
  }

  async function alihMic() {
    const c = klien.current;
    if (!c) return;
    setSibuk(true);
    setPesan(null);
    try {
      if (mic.current) {
        const nyala = !micNyala;
        await mic.current.setEnabled(nyala);
        setMicNyala(nyala);
      } else {
        const { default: AgoraRTC } = await import("agora-rtc-sdk-ng");
        mic.current = await AgoraRTC.createMicrophoneAudioTrack();
        await c.publish(mic.current);
        setMicNyala(true);
      }
    } catch (e) {
      setPesan(pesanPerangkat(e, "mikrofon"));
    } finally {
      setSibuk(false);
    }
  }

  async function alihKamera() {
    const c = klien.current;
    if (!c || berbagiLayar) return;
    setSibuk(true);
    setPesan(null);
    try {
      if (kamera.current) {
        const nyala = !kameraNyala;
        await kamera.current.setEnabled(nyala);
        setKameraNyala(nyala);
      } else {
        const { default: AgoraRTC } = await import("agora-rtc-sdk-ng");
        kamera.current = await AgoraRTC.createCameraVideoTrack();
        await c.publish(kamera.current);
        setVideoLokal(kamera.current);
        setKameraNyala(true);
      }
    } catch (e) {
      setPesan(pesanPerangkat(e, "kamera"));
    } finally {
      setSibuk(false);
    }
  }

  async function hentikanLayar() {
    const c = klien.current;
    const t = layar.current;
    layar.current = null;
    setBerbagiLayar(false);
    if (c && t) {
      await c.unpublish(t).catch(() => {});
      t.stop();
      t.close();
    }
    if (c && kamera.current) {
      await c.publish(kamera.current).catch(() => {});
      setVideoLokal(kamera.current);
    } else {
      setVideoLokal(null);
    }
  }

  // Satu klien hanya menyiarkan satu video: kamera diganti layar selama berbagi layar.
  async function alihLayar() {
    const c = klien.current;
    if (!c) return;
    if (berbagiLayar) return hentikanLayar();
    setSibuk(true);
    setPesan(null);
    try {
      const { default: AgoraRTC } = await import("agora-rtc-sdk-ng");
      const hasil = await AgoraRTC.createScreenVideoTrack({}, "disable");
      const t = Array.isArray(hasil) ? hasil[0] : hasil;
      if (kamera.current) await c.unpublish(kamera.current);
      await c.publish(t);
      layar.current = t;
      t.on("track-ended", () => void hentikanLayar());
      setVideoLokal(t);
      setBerbagiLayar(true);
    } catch (e) {
      setPesan(pesanPerangkat(e, "layar"));
    } finally {
      setSibuk(false);
    }
  }

  async function keluar() {
    await bersihkan();
    setTahap({ t: "keluar" });
  }

  if (tahap !== "di_ruang") {
    return (
      <Bingkai>
        <p className="text-muted-foreground">{izin.mapel}</p>
        <h1 className="text-3xl font-semibold text-primary">{izin.judul}</h1>
        <p className="mt-4 text-lg">
          Ruang kelas terbuka sampai pukul {jam(izin.selesaiPada)} WIB.
          {izin.peran === "admin" &&
            " Anda masuk sebagai admin untuk memantau kelas."}
        </p>
        {!kameraTersedia && (
          <p
            role="status"
            className="mt-6 rounded-xl border border-accent bg-accent/30 p-4 text-accent-foreground"
          >
            {PESAN_TANPA_KAMERA}
          </p>
        )}
        <fieldset
          disabled={!kameraTersedia}
          className="mt-6 space-y-2 rounded-xl border bg-card p-4 disabled:opacity-60"
        >
          <legend className="px-1 font-semibold">Saat masuk</legend>
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              checked={micNyala}
              onChange={(e) => setMicNyala(e.target.checked)}
              className="size-5 accent-primary"
            />
            Nyalakan mikrofon
          </label>
          <label className="flex min-h-11 items-center gap-3">
            <input
              type="checkbox"
              checked={kameraNyala}
              onChange={(e) => setKameraNyala(e.target.checked)}
              className="size-5 accent-primary"
            />
            Nyalakan kamera
          </label>
          <p className="text-sm text-muted-foreground">
            Browser akan meminta izin kamera dan mikrofon. Keduanya bisa
            dinyalakan atau dimatikan lagi di dalam ruang.
          </p>
        </fieldset>
        {tahap === "bergabung" && (micNyala || kameraNyala) && (
          <p role="status" className="mt-4 font-medium">
            Bila browser menampilkan permintaan izin kamera atau mikrofon di
            dekat alamat situs, pilih Izinkan agar bisa masuk.
          </p>
        )}
        <p role="alert" className="mt-4 text-destructive empty:hidden">
          {pesan}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={gabung}
            disabled={tahap === "bergabung"}
            className={cn(
              tombol,
              "bg-primary text-primary-foreground hover:bg-primary/90",
            )}
          >
            {tahap === "bergabung" ? "Menyambungkan…" : "Masuk ruang kelas"}
          </button>
          <Link
            href="/kelas-saya"
            className={cn(tombol, "border bg-card hover:border-primary")}
          >
            Batal
          </Link>
        </div>
      </Bingkai>
    );
  }

  // Ustad (atau layar yang sedang dibagikan) menjadi tampilan utama; yang lain di bawahnya.
  const uidUstad = izin.peserta.find((p) => p.peran === "ustad")?.uid;
  const ustadRemote = remote.find((r) => r.uid === uidUstad);
  const utama =
    izin.peran === "ustad"
      ? { uid: izin.uid, video: videoLokal, lokal: true }
      : ustadRemote
        ? { uid: ustadRemote.uid, video: ustadRemote.video, lokal: false }
        : null;
  const lainnya = [
    ...(izin.peran !== "ustad"
      ? [{ uid: izin.uid, video: videoLokal, lokal: true }]
      : []),
    ...hadir
      .filter((u) => u !== utama?.uid)
      .map((u) => ({
        uid: u,
        video: remote.find((r) => r.uid === u)?.video ?? null,
        lokal: false,
      })),
  ];

  return (
    <div className="flex flex-1 flex-col bg-header text-header-foreground">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 pt-4 lg:px-6">
        <h1 className="font-heading text-xl font-semibold after:hidden">
          {izin.judul}
        </h1>
        <p className="text-sm text-header-foreground/80">
          Sampai pukul {jam(izin.selesaiPada)} WIB · {hadir.length + 1} orang di
          ruang
        </p>
      </div>
      <p
        role="status"
        className="mx-auto w-full max-w-6xl px-4 pt-2 text-sm text-accent empty:hidden lg:px-6"
      >
        {koneksi === "RECONNECTING"
          ? "Koneksi terputus, mencoba menyambung lagi…"
          : koneksi === "DISCONNECTED"
            ? "Terputus dari ruang kelas. Keluar lalu masuk lagi."
            : ""}
      </p>

      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-3 px-4 py-4 lg:px-6">
        {utama ? (
          <Ubin
            video={utama.video}
            nama={nama(utama.uid)}
            keterangan={berbagiLayar && utama.lokal ? "Layar Anda" : "Ustad"}
            besar
            cermin={utama.lokal && !berbagiLayar}
          />
        ) : (
          <div className="grid min-h-56 place-items-center rounded-xl bg-white/5 p-6 text-center">
            <p>Menunggu ustad masuk ruang kelas…</p>
          </div>
        )}
        {lainnya.length > 0 && (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {lainnya.map((u) => (
              <li key={u.uid}>
                <Ubin
                  video={u.video}
                  nama={nama(u.uid)}
                  keterangan={
                    u.lokal
                      ? berbagiLayar
                        ? "Layar Anda"
                        : undefined
                      : peranUid(u.uid) === "murid"
                        ? "Murid"
                        : peranUid(u.uid) === "ustad"
                          ? "Ustad"
                          : undefined
                  }
                  cermin={u.lokal && !berbagiLayar}
                />
              </li>
            ))}
          </ul>
        )}
      </div>

      <p
        role="alert"
        className="mx-auto w-full max-w-6xl px-4 text-sm text-accent empty:hidden lg:px-6"
      >
        {pesan}
      </p>
      <div className="sticky bottom-0 border-t border-white/10 bg-header">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-center gap-2 px-4 py-3 lg:px-6">
          <button
            type="button"
            onClick={alihMic}
            disabled={sibuk || !kameraTersedia}
            aria-pressed={micNyala}
            className={cn(
              tombol,
              micNyala
                ? "bg-white/15 hover:bg-white/25"
                : "bg-white text-primary hover:bg-white/90",
            )}
          >
            {micNyala ? "Matikan mikrofon" : "Nyalakan mikrofon"}
          </button>
          <button
            type="button"
            onClick={alihKamera}
            disabled={sibuk || berbagiLayar || !kameraTersedia}
            aria-pressed={kameraNyala}
            className={cn(
              tombol,
              kameraNyala
                ? "bg-white/15 hover:bg-white/25"
                : "bg-white text-primary hover:bg-white/90",
            )}
          >
            {kameraNyala ? "Matikan kamera" : "Nyalakan kamera"}
          </button>
          {izin.peran === "ustad" && (
            <button
              type="button"
              onClick={alihLayar}
              disabled={sibuk}
              aria-pressed={berbagiLayar}
              className={cn(tombol, "bg-white/15 hover:bg-white/25")}
            >
              {berbagiLayar ? "Hentikan berbagi layar" : "Bagikan layar"}
            </button>
          )}
          <button
            type="button"
            onClick={keluar}
            className={cn(
              tombol,
              "bg-destructive text-white hover:bg-destructive/90",
            )}
          >
            Keluar
          </button>
        </div>
      </div>
    </div>
  );
}

// Satu kotak video. Track Agora diputar ke elemen div lewat track.play().
function Ubin({
  video,
  nama,
  keterangan,
  besar,
  cermin,
}: {
  video: ILocalVideoTrack | IRemoteVideoTrack | null;
  nama: string;
  keterangan?: string;
  besar?: boolean;
  cermin?: boolean;
}) {
  const wadah = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wadah.current;
    if (!video || !el) return;
    video.play(el, { fit: besar ? "contain" : "cover", mirror: cermin });
    return () => {
      video.stop();
    };
  }, [video, besar, cermin]);

  return (
    <figure
      className={cn(
        "relative overflow-hidden rounded-xl bg-black/40",
        besar ? "aspect-video max-h-[70vh] w-full" : "aspect-video",
      )}
    >
      <div ref={wadah} className="absolute inset-0" />
      {!video && (
        <div className="absolute inset-0 grid place-items-center">
          <span
            aria-hidden
            className={cn(
              "grid place-items-center rounded-full bg-white/10 font-heading font-semibold",
              besar ? "size-24 text-4xl" : "size-14 text-2xl",
            )}
          >
            {nama.slice(0, 1).toUpperCase()}
          </span>
        </div>
      )}
      <figcaption className="absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate rounded-md bg-black/60 px-2 py-1 text-sm">
        {nama}
        {keterangan && (
          <span className="text-header-foreground/75"> · {keterangan}</span>
        )}
      </figcaption>
    </figure>
  );
}
