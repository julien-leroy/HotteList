import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { loadCourses } from "@/lib/courses";

// Route simple (pas une action serveur) : elle reste valable après une mise à jour du site,
// même pour une page ouverte depuis le cache hors ligne du téléphone.

const noStore = { headers: { "Cache-Control": "no-store" } };

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401, ...noStore });
  return NextResponse.json(await loadCourses(user.id), noStore);
}

/** Cocher / décocher un cadeau. Corps : { changes: [{ giftId, done }] } (plusieurs d'un coup au retour du réseau). */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Non connecté" }, { status: 401, ...noStore });
  const body = (await req.json().catch(() => null)) as { changes?: unknown } | null;
  const changes = Array.isArray(body?.changes) ? body.changes.slice(0, 200) : [];
  for (const c of changes as { giftId?: unknown; done?: unknown }[]) {
    if (typeof c?.giftId !== "string" || typeof c.done !== "boolean") continue;
    // Ne touche qu'à ma propre participation ; un cadeau quitté entre-temps est simplement ignoré
    await db.giftParticipant.updateMany({
      where: { giftId: c.giftId, userId: user.id },
      data: { status: c.done ? "ACHETE" : "A_ACHETER" },
    });
  }
  return NextResponse.json({ ok: true }, noStore);
}
