import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";

// Point d'entrée de l'appli installée (start_url du manifeste) : on rouvre directement
// la dernière famille visitée sur cet appareil, sinon la seule famille, sinon « Mes familles ».
export async function GET(req: Request) {
  const go = (path: string) => NextResponse.redirect(new URL(path, req.url));
  const user = await getCurrentUser();
  if (!user) return go("/");
  const last = (await cookies()).get("hl-derniere-famille")?.value;
  const fams = await db.membership.findMany({ where: { userId: user.id }, select: { family: { select: { slug: true } } } });
  if (last && fams.some((m) => m.family.slug === last)) return go(`/f/${last}`);
  if (fams.length === 1) return go(`/f/${fams[0].family.slug}`);
  return go("/familles");
}
