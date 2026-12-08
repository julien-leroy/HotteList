import { db } from "@/lib/db";
import { personSelect } from "@/lib/queries";
import type { AvatarPerson } from "@/components/avatar";

/** Un cadeau que j'offre (seul ou à plusieurs). `done` : je l'ai géré (acheté, commandé, peu importe). */
export type CourseItem = {
  giftId: string;
  title: string;
  price: string | null;
  url: string | null;
  imageUrl: string | null;
  group: boolean;
  others: string[];
  done: boolean;
  recipient: AvatarPerson & { id: string };
  family: { name: string; slug: string };
  changedSinceMine: boolean;
};

export type CourseDraw = {
  key: string;
  family: { name: string; slug: string };
  /** null tant que le tirage n'est pas découvert : le nom ne quitte pas le serveur */
  receiver: { id: string; firstName: string } | null;
  budget: string | null;
};

export type CoursesData = { userId: string; at: number; items: CourseItem[]; draws: CourseDraw[] };

/** Tout ce que l'utilisateur offre, dans les familles dont il fait toujours partie. Sert la page et l'API (hors ligne). */
export async function loadCourses(userId: string): Promise<CoursesData> {
  const myFamilies = (await db.membership.findMany({ where: { userId }, select: { familyId: true } })).map((m) => m.familyId);
  const parts = await db.giftParticipant.findMany({
    where: { userId, gift: { archivedAt: null, deletedAt: null, familyId: { in: myFamilies } } },
    include: {
      gift: {
        include: {
          recipient: { select: personSelect },
          family: { select: { name: true, slug: true } },
          participants: { include: { user: { select: { id: true, firstName: true } } } },
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });
  const draws = await db.secretSantaAssignment.findMany({
    where: { giverId: userId, santa: { familyId: { in: myFamilies } } },
    include: { receiver: { select: { id: true, firstName: true } }, santa: { include: { family: { select: { name: true, slug: true } } } } },
  });

  return {
    userId,
    at: Date.now(),
    items: parts.map((p) => ({
      giftId: p.giftId,
      title: p.gift.title,
      price: p.gift.price,
      url: p.gift.url,
      imageUrl: p.gift.imageUrl,
      group: p.gift.takeMode === "A_PLUSIEURS",
      others: p.gift.participants.filter((x) => x.userId !== userId).map((x) => x.user.firstName),
      done: p.status !== "A_ACHETER",
      recipient: p.gift.recipient,
      family: p.gift.family,
      changedSinceMine: p.gift.contentUpdatedAt > p.createdAt,
    })),
    draws: draws.map((d) => ({
      key: d.santaId,
      family: d.santa.family,
      receiver: d.revealedAt ? d.receiver : null,
      budget: d.santa.budget,
    })),
  };
}
