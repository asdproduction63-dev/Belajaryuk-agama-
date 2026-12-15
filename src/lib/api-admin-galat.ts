import "server-only";
import type { z } from "zod";
import { galatAdmin } from "@/lib/api-admin";

// Baca body JSON lalu validasi dengan skema Zod. Hasilnya data atau Response 400 siap pakai.
export async function bacaBody<T extends z.ZodType>(
  request: Request,
  skema: T,
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; respons: Response }> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return {
      ok: false,
      respons: galatAdmin(
        400,
        "parameter_tidak_valid",
        "Isi permintaan harus JSON.",
      ),
    };
  }
  const hasil = skema.safeParse(body);
  if (!hasil.success) {
    return {
      ok: false,
      respons: galatAdmin(
        400,
        "parameter_tidak_valid",
        "Periksa lagi isian yang ditandai.",
        {
          rincian: hasil.error.flatten().fieldErrors,
        },
      ),
    };
  }
  return { ok: true, data: hasil.data };
}
