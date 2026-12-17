import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

// Point d'entrée de l'appli installée (start_url du manifeste) : on rouvre directement
// la dernière famille visitée sur cet appareil, sinon la seule famille, sinon « Mes familles ».
//
// Redirection RELATIVE (« Location: /f/… ») : derrière Caddy, req.url vaut http://localhost:9000/…,
// et une adresse absolue construite à partir de lui renverrait le téléphone sur localhost.
const go = (path: string) => new Response(null, { status: 307, headers: { Location: path, "Cache-Control": "no-store" } });

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return go("/connexion");
  const last = (await cookies()).get("hl-derniere-famille")?.value;
  const fams = await db.membership.findMany({ where: { userId: user.id }, select: { family: { select: { slug: true } } } });
  if (last && fams.some((m) => m.family.slug === last)) return go(`/f/${encodeURIComponent(last)}`);
  if (fams.length === 1) return go(`/f/${fams[0].family.slug}`);
  return go("/familles");
}
