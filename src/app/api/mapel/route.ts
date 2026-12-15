import { ambilDaftarMapel } from "@/lib/data/mapel";

// GET /api/mapel → 200 { data: MapelPublik[] }, urut sesuai kolom urutan.
export async function GET() {
  const data = await ambilDaftarMapel();
  return Response.json({ data });
}
