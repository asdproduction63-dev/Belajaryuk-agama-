import "server-only";

import { RtcRole, RtcTokenBuilder } from "agora-token";

// Kunci Agora dibaca dari lingkungan server (.env.local). App Certificate tidak pernah
// dikirim ke browser; App ID memang dikirim karena dibutuhkan SDK di browser.
const POLA_KUNCI = /^[0-9a-f]{32}$/i;

export function konfigurasiAgora() {
  const appId = process.env.AGORA_APP_ID?.trim() ?? "";
  const sertifikat = process.env.AGORA_APP_CERTIFICATE?.trim() ?? "";
  return POLA_KUNCI.test(appId) && POLA_KUNCI.test(sertifikat)
    ? { appId, sertifikat }
    : null;
}

// Nama channel Agora per kelas (huruf, angka, dan tanda hubung; maksimal 64 karakter).
export const channelKelas = (kelasId: string) => `by-${kelasId}`.slice(0, 64);

// UID Agora berupa bilangan 32-bit tanpa tanda. Dibuat tetap dari id akun (FNV-1a), agar
// orang yang sama selalu mendapat UID yang sama dan namanya bisa dicocokkan di ruang.
export function uidAgora(userId: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < userId.length; i++) {
    h ^= userId.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // 0 berarti "pilihkan acak" di Agora, jadi dihindari.
  return h >>> 0 || 1;
}

// Token masuk channel, berlaku sampai kelas berakhir ditambah kelonggaran, paling lama
// 24 jam. Semua peserta boleh menyiarkan suara/video (kelas kecil, mode rtc).
export function buatTokenRtc(
  konfig: { appId: string; sertifikat: string },
  channel: string,
  uid: number,
  berlakuSampai: number,
  sekarang = Date.now(),
) {
  const detik = Math.min(
    24 * 60 * 60,
    Math.max(60, Math.ceil((berlakuSampai - sekarang) / 1000)),
  );
  return RtcTokenBuilder.buildTokenWithUid(
    konfig.appId,
    konfig.sertifikat,
    channel,
    uid,
    RtcRole.PUBLISHER,
    detik,
    detik,
  );
}
