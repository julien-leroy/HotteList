import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";

// Sur une vraie base SQLite temporaire (jamais data/hottelist.db)
const dir = mkdtempSync(path.join(tmpdir(), "hottelist-"));
process.env.DATABASE_URL = `file:${path.join(dir, "test.db")}`;

let db: typeof import("@/lib/db").db;
let lib: typeof import("@/lib/event-archive");
beforeAll(async () => {
  execFileSync("npx", ["prisma", "migrate", "deploy"], { env: process.env, stdio: "ignore" });
  db = (await import("@/lib/db")).db;
  lib = await import("@/lib/event-archive");
}, 60_000);
afterAll(async () => {
  await db.$disconnect();
  rmSync(dir, { recursive: true, force: true });
});

async function family(eventName: string, day: string) {
  const [a, b] = await Promise.all(["Ana", "Bob"].map((firstName) => db.user.create({ data: { firstName } })));
  const f = await db.family.create({
    data: {
      name: "Test", slug: `t-${Math.random()}`, createdById: a.id, eventName, eventDate: new Date(`${day}T12:00:00Z`), santaMode: true,
      memberships: { create: [a, b].map((u) => ({ userId: u.id, joinedAt: new Date("2026-01-01") })) },
      secretSantas: { create: { createdById: a.id, assignments: { create: [{ giverId: a.id, receiverId: b.id }] } } },
    },
  });
  const gift = (title: string, takeMode: string, by?: string) =>
    db.gift.create({ data: { familyId: f.id, recipientId: a.id, createdById: a.id, kind: "SOUHAIT", title, takeMode, ...(by ? { participants: { create: { userId: by } } } : {}) } });
  await gift("offert", "SEUL", b.id);
  await gift("libre", "AUCUN");
  return { a, b, f };
}

it("Noël : archive l'offert, garde le reste, finit le tirage, reconduit, et prévient une fois", async () => {
  const { a, b, f } = await family("Noël", "2026-12-25");
  await lib.closeDueEvents(new Date("2026-12-31T12:00:00Z"));
  expect(await db.eventArchive.count({ where: { familyId: f.id } })).toBe(0);

  const now = new Date("2027-01-01T08:00:00Z");
  await Promise.all([lib.closeDueEvents(now), lib.closeDueEvents(now)]);
  await lib.closeDueEvents(now);
  expect(await db.eventArchive.count({ where: { familyId: f.id } })).toBe(1);
  const gifts = await db.gift.findMany({ where: { familyId: f.id }, orderBy: { title: "desc" } });
  expect(gifts.map((g) => [g.title, g.archiveYear])).toEqual([["offert", 2026], ["libre", null]]);
  expect(await db.secretSanta.count({ where: { familyId: f.id } })).toBe(0);
  expect((await db.family.findUniqueOrThrow({ where: { id: f.id } })).eventDate.toISOString()).toContain("2027-12-25");

  const [news] = await lib.archiveNews(a.id, now);
  expect(news).toMatchObject({ label: "Noël 2026", total: 1, received: 1, given: 0, next: { name: "Noël" } });
  expect(await lib.archiveNews(b.id, now)).toMatchObject([{ received: 0, given: 1 }]);
  await db.membership.updateMany({ where: { userId: a.id }, data: { archiveSeenId: news.archiveId } });
  expect(await lib.archiveNews(a.id, now)).toEqual([]);

  const late = await db.user.create({ data: { firstName: "Tard", memberships: { create: { familyId: f.id, joinedAt: new Date("2027-01-02") } } } });
  expect(await lib.archiveNews(late.id, now)).toEqual([]);
});

it("anniversaire : archivé, la suite reste à choisir ; rien avant l'événement", async () => {
  const { a, f } = await family("Anniversaire de Papa", "2027-03-14");
  expect(await lib.closeEvent(f.id, new Date("2027-03-14T12:00:00Z"))).toBe(false);
  await lib.closeDueEvents(new Date("2027-03-21T08:00:00Z"));
  expect(await lib.archiveNews(a.id, new Date("2027-03-21T08:00:00Z"))).toMatchObject([{ label: "Anniversaire de Papa 2027", next: null }]);
  expect((await db.family.findUniqueOrThrow({ where: { id: f.id } })).eventDate.toISOString()).toContain("2027-03-14");
});
