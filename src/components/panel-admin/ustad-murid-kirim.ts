// Kirim permintaan ke API admin ustad/murid dari browser dan rapikan galatnya untuk form.
// Bentuk galat API: { error: { kode, pesan, rincian?: Record<isian, string[]> } }.

export type HasilKirim<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      status: number;
      kode: string;
      pesan: string;
      rincian: Record<string, string[]>;
    };

export const PESAN_BUKAN_ADMIN = "Masuk dengan akun admin untuk menyimpan.";

export async function kirimAdmin<T = unknown>(
  url: string,
  method: "POST" | "PATCH" | "DELETE",
  body?: unknown,
): Promise<HasilKirim<T>> {
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers:
        body === undefined ? undefined : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    return {
      ok: false,
      status: 0,
      kode: "jaringan",
      pesan: "Tidak bisa terhubung ke server. Periksa internet lalu coba lagi.",
      rincian: {},
    };
  }

  const isi: unknown = await res.json().catch(() => null);
  if (res.ok) {
    return { ok: true, data: (isi as { data: T } | null)?.data as T };
  }
  if (res.status === 401 || res.status === 403) {
    return {
      ok: false,
      status: res.status,
      kode: "bukan_admin",
      pesan: PESAN_BUKAN_ADMIN,
      rincian: {},
    };
  }
  const galat = (
    isi as {
      error?: {
        kode?: string;
        pesan?: string;
        rincian?: Record<string, string[] | undefined>;
      };
    } | null
  )?.error;
  const rincian: Record<string, string[]> = {};
  for (const [k, v] of Object.entries(galat?.rincian ?? {})) {
    if (Array.isArray(v) && v.length) rincian[k] = v;
  }
  return {
    ok: false,
    status: res.status,
    kode: galat?.kode ?? "galat",
    pesan:
      galat?.pesan ??
      (res.status === 404
        ? "Data tidak ditemukan. Mungkin sudah dihapus."
        : "Gagal menyimpan. Coba lagi sebentar lagi."),
    rincian,
  };
}
