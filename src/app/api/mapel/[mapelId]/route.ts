import { ambilDetailMapel } from "@/lib/data/mapel";

// GET /api/mapel/:mapelId → 200 { data: DetailMapelPublik } atau 404 { error }.
export async function GET(
  _req: Request,
  ctx: RouteContext<"/api/mapel/[mapelId]">,
) {
  const { mapelId } = await ctx.params;
  const data = await ambilDetailMapel(mapelId);
  if (!data) {
    return Response.json(
      { error: { kode: "tidak_ditemukan", pesan: "Mapel tidak ditemukan." } },
      { status: 404 },
    );
  }
  return Response.json({ data });
}
