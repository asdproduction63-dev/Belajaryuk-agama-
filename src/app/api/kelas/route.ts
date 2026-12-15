import type { NextRequest } from "next/server";
import { z } from "zod";
import { daftarKelasTersedia, skemaFilterKelas } from "@/lib/data/kelas";

// GET /api/kelas?mapel=<id>&ustad=<id>&cara=semua|online|offline&penuh=tampil|sembunyi
// → 200 { data: KelasTersedia[] } (urut waktu mulai) atau 400 { error }.
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const filter = skemaFilterKelas.safeParse({
    mapel: q.get("mapel") || undefined,
    ustad: q.get("ustad") || undefined,
    cara: q.get("cara") || undefined,
    penuh: q.get("penuh") || undefined,
  });
  if (!filter.success) {
    return Response.json(
      {
        error: {
          kode: "parameter_tidak_valid",
          pesan: "Parameter jadwal tidak valid.",
          rincian: z.flattenError(filter.error).fieldErrors,
        },
      },
      { status: 400 },
    );
  }
  const data = await daftarKelasTersedia(filter.data);
  return Response.json({ data });
}
