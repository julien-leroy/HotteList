import { activity } from "./activity";
import { db } from "./db";
import { eventLabel, isArchiveDue, isChristmas, nextChristmas } from "./event-cycle";
import { isEventOver, parisDay } from "./utils";

/**
 * Clôt l'événement passé d'une famille : les cadeaux réservés ou à plusieurs partent dans
 * « Années passées », le tirage du Secret Santa se termine, et Noël est reconduit à l'année suivante.
 * Un événement ne se clôt qu'une fois (clé unique famille + jour). Chaque membre en est prévenu
 * par une popup à sa prochaine visite (`archiveNews`).
 */
export async function closeEvent(familyId: string, now = new Date()): Promise<boolean> {
  try {
    const done = await db.$transaction(async (tx) => {
      const family = await tx.family.findUnique({ where: { id: familyId } });
      if (!family || !isEventOver(family.eventDate, now)) return null;
      const eventDay = parisDay(family.eventDate);
      if (await tx.eventArchive.findUnique({ where: { familyId_eventDay: { familyId, eventDay } } })) return null;

      const year = Number(eventDay.slice(0, 4));
      const { count } = await tx.gift.updateMany({
        where: { familyId, archivedAt: null, deletedAt: null, takeMode: { in: ["SEUL", "A_PLUSIEURS"] } },
        data: { archivedAt: now, archiveYear: year, archiveEvent: family.eventName },
      });
      await tx.secretSanta.deleteMany({ where: { familyId } });
      await tx.eventArchive.create({ data: { familyId, eventName: family.eventName, eventDay, year, giftCount: count, archivedAt: now } });
      if (isChristmas(family.eventName, family.eventDate)) {
        await tx.family.update({ where: { id: familyId }, data: { eventDate: nextChristmas(family.eventDate, now) } });
      }
      return `${eventLabel(family.eventName, year)} · ${family.name} : ${count} cadeau${count > 1 ? "x" : ""}`;
    });
    if (done) activity("archive", done);
    return Boolean(done);
  } catch (e) {
    // Deux clôtures au même instant : l'autre a gagné, il n'y a plus rien à faire
    if ((e as { code?: string }).code === "P2002") return false;
    throw e;
  }
}

/** Clôt tous les événements passés depuis une semaine. Lancé au démarrage puis toutes les heures. */
export async function closeDueEvents(now = new Date()) {
  const families = await db.family.findMany({ where: { eventDate: { lt: now } }, select: { id: true, eventDate: true } });
  for (const f of families) {
    if (!isArchiveDue(f.eventDate, now)) continue;
    await closeEvent(f.id, now).catch((e) => console.error("[archive]", f.id, e));
  }
}

export type ArchiveNews = {
  familyId: string;
  archiveId: string;
  familyName: string;
  slug: string;
  label: string;
  /** cadeaux archivés dans toute la famille */
  total: number;
  received: number;
  given: number;
  /** prochain événement, ou null s'il reste à choisir */
  next: { name: string; date: string } | null;
};

/** Le dernier archivage de chacune de mes familles que je n'ai pas encore vu (popup, une seule fois). */
export async function archiveNews(userId: string, now = new Date()): Promise<ArchiveNews[]> {
  const memberships = await db.membership.findMany({
    where: { userId, family: { archives: { some: {} } } },
    include: { family: { include: { archives: { orderBy: { archivedAt: "desc" }, take: 1 } } } },
  });
  const news: ArchiveNews[] = [];
  for (const m of memberships) {
    const a = m.family.archives[0];
    if (!a || m.archiveSeenId === a.id || m.joinedAt > a.archivedAt) continue;
    const mine = { familyId: m.familyId, archivedAt: a.archivedAt, deletedAt: null };
    const [received, given] = await Promise.all([
      db.gift.count({ where: { ...mine, recipientId: userId } }),
      db.gift.count({ where: { ...mine, participants: { some: { userId } } } }),
    ]);
    news.push({
      familyId: m.familyId,
      archiveId: a.id,
      familyName: m.family.name,
      slug: m.family.slug,
      label: eventLabel(a.eventName, a.year),
      total: a.giftCount,
      received,
      given,
      next: isEventOver(m.family.eventDate, now) ? null : { name: m.family.eventName, date: m.family.eventDate.toISOString() },
    });
  }
  return news;
}
