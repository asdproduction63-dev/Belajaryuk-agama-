import { penggunaDariSesi } from "@/lib/api-pengguna";
import {
  buatTokenRtc,
  channelKelas,
  konfigurasiAgora,
  uidAgora,
} from "@/lib/agora";
import { aksesRuangKelas } from "@/lib/data/tautan";

const tanpaCache = { "Cache-Control": "private, no-store" };
const galat = (
  status: number,
  kode: string,
  pesan: string,
  tambahan?: Record<string, unknown>,
) =>
  Response.json(
    { error: { kode, pesan, ...tambahan } },
    { status, headers: tanpaCache },
  );

// Kelonggaran token setelah jadwal berakhir, agar kelas yang molor sebentar tidak terputus.
const MENIT_LONGGAR = 15;

// POST /api/kelas/:kelasId/ruang → izin masuk ruang video Belajar Yuk (Agora).
// 200 { data: { appId, channel, token, uid, peran, judul, mapel, bukaPada, selesaiPada,
//   peserta: { uid, nama, peran }[] } }
// | 401 | 403 | 404 tidak ada atau tidak berhak | 409 bukan_ruang (kelas memakai Zoom/Meet
// atau di rumah), belum_buka (bukaPada), selesai | 503 kunci Agora belum disiapkan.
export async function POST(
  _request: Request,
  ctx: RouteContext<"/api/kelas/[kelasId]/ruang">,
) {
  const akses = await penggunaDariSesi();
  if (!akses.ok) return akses.respons;

  const { kelasId } = await ctx.params;
  const hasil = await aksesRuangKelas(akses.pengguna, kelasId);
  if (!hasil.ok) {
    switch (hasil.kode) {
      case "tidak_ditemukan":
        return galat(
          404,
          hasil.kode,
          "Kelas tidak ditemukan atau Anda tidak terdaftar di kelas ini.",
        );
      case "bukan_ruang":
        return galat(
          409,
          hasil.kode,
          "Kelas ini tidak memakai ruang kelas Belajar Yuk.",
        );
      case "selesai":
        return galat(
          409,
          hasil.kode,
          "Kelas sudah berakhir, ruang kelas sudah ditutup.",
        );
      case "belum_buka":
        return galat(409, hasil.kode, "Ruang kelas belum dibuka.", {
          bukaPada: hasil.bukaPada,
        });
    }
  }

  const konfig = konfigurasiAgora();
  if (!konfig) {
    return galat(
      503,
      "ruang_belum_siap",
      "Ruang kelas belum disiapkan pengelola. Hubungi admin.",
    );
  }

  const d = hasil.data;
  const channel = channelKelas(d.kelasId);
  const uid = uidAgora(akses.pengguna.userId);
  const token = buatTokenRtc(
    konfig,
    channel,
    uid,
    d.selesaiPada + MENIT_LONGGAR * 60_000,
  );
  return Response.json(
    {
      data: {
        appId: konfig.appId,
        channel,
        token,
        uid,
        peran: d.peran,
        judul: d.judul,
        mapel: d.mapel,
        bukaPada: d.bukaPada,
        selesaiPada: d.selesaiPada,
        peserta: d.peserta.map((p) => ({
          uid: uidAgora(p.userId),
          nama: p.nama,
          peran: p.peran,
        })),
      },
    },
    { headers: tanpaCache },
  );
}
