import type { NextRequest } from "next/server";
import { z } from "zod";
import { cariUstad, skemaFilterUstad } from "@/lib/data/ustad";

// GET /api/ustad?mapel=<id>&cara=semua|online|offline&cari=<teks>
// → 200 { data: UstadPublik[] } atau 400 { error } bila parameter tidak valid.
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const filter = skemaFilterUstad.safeParse({
    mapel: q.get("mapel") || undefined,
    cara: q.get("cara") || undefined,
    cari: q.get("cari") || undefined,
  });
  if (!filter.success) {
    return Response.json(
      {
        error: {
          kode: "parameter_tidak_valid",
          pesan: "Parameter pencarian tidak valid.",
          rincian: z.flattenError(filter.error).fieldErrors,
        },
      },
      { status: 400 },
    );
  }
  const data = await cariUstad(filter.data);
  return Response.json({ data });
}
