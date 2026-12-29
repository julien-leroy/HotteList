"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { isVerified, requireUser, tokenDigest } from "@/lib/auth";
import { mailEnabled } from "@/lib/mail";
import { requireAdmin, requireMember } from "@/lib/queries";
import { defaultEventDate, isEventOver, parisDay, randomColor, randomToken, slugify } from "@/lib/utils";
import type { FormState } from "./auth";
import { activity } from "@/lib/activity";
import { closeEvent } from "@/lib/event-archive";

export type ActionResult = { ok: true; url?: string; message?: string } | { ok: false; error: string };

function fail(e: unknown): ActionResult {
  return { ok: false, error: e instanceof Error ? e.message : "Une erreur est survenue." };
}

const nameSchema = z.string().trim().min(2, "Donnez un nom à la famille.").max(60);
const eventNameSchema = z.string().trim().min(2, "Donnez un titre à l'événement.").max(60);
const isoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choisissez une date.");

function parseEventDate(iso: string) {
  const d = new Date(`${isoDateSchema.parse(iso)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) throw new Error("Date invalide.");
  if (parisDay(d) < parisDay(new Date())) throw new Error("La date de l'événement est déjà passée.");
  return d;
}

export async function createFamily(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  if (!user.verified) {
    return { error: mailEnabled() ? "Confirmez d'abord votre adresse e-mail pour créer une famille." : "Créez d'abord votre compte pour créer une famille." };
  }
  const parsed = nameSchema.safeParse(formData.get("name"));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  // Événement : Noël le 25 décembre par défaut, ou titre et date choisis
  let eventName = "Noël";
  let eventDate = defaultEventDate();
  try {
    if (formData.get("eventName")) eventName = eventNameSchema.parse(formData.get("eventName"));
    if (formData.get("eventDate")) eventDate = parseEventDate(String(formData.get("eventDate")));
  } catch (e) {
    return { error: e instanceof z.ZodError ? e.issues[0].message : (e as Error).message };
  }
  const family = await db.family.create({
    data: {
      name: parsed.data,
      slug: slugify(parsed.data),
      createdById: user.id,
      eventName,
      eventDate,
      santaMode: formData.get("santa") === "on",
      memberships: { create: { userId: user.id, role: "ADMIN" } },
    },
  });
  activity("famille", `« ${family.name} » créée par ${user.firstName}`);
  redirect(`/f/${family.slug}`);
}

export async function joinFamily(familyId: string, managedIds: string[] = []) {
  const user = await requireUser();
  const family = await db.family.findUniqueOrThrow({ where: { id: familyId } });
  const ids = [user.id, ...managedIds.filter((id) => user.managedIds.includes(id))];
  const already = await db.membership.findUnique({ where: { userId_familyId: { userId: user.id, familyId } }, select: { id: true } });
  if (!already) {
    const extra = ids.length > 1 ? ` (+ ${ids.length - 1} compte${ids.length > 2 ? "s" : ""} géré${ids.length > 2 ? "s" : ""})` : "";
    activity("arrivée", `${user.firstName} rejoint ${family.name}${extra}`);
  }
  for (const userId of ids) {
    await db.membership.upsert({
      where: { userId_familyId: { userId, familyId } },
      create: { userId, familyId, role: "MEMBRE" },
      update: {},
    });
  }
  redirect(`/f/${family.slug}`);
}

export async function leaveFamily(familyId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const m = await requireMember(user.id, familyId);
    if (m.role === "ADMIN") {
      const admins = await db.membership.count({ where: { familyId, role: "ADMIN" } });
      const members = await db.membership.count({ where: { familyId, user: { managedById: null } } });
      if (admins <= 1 && members > 1) throw new Error("Nommez un autre admin avant de quitter la famille.");
    }
    const ids = [user.id, ...user.managedIds];
    await db.$transaction(async (tx) => {
      await tx.membership.deleteMany({ where: { familyId, userId: { in: ids } } });
      await releaseParticipations(tx, familyId, ids);
    });
  } catch (e) {
    return fail(e);
  }
  redirect("/familles");
}

/** Ajoute ou retire un compte géré d'une famille dont je suis membre. */
export async function setManagedInFamily(familyId: string, managedId: string, inFamily: boolean): Promise<ActionResult> {
  try {
    const user = await requireUser();
    if (!user.managedIds.includes(managedId)) throw new Error("Ce compte n'est pas géré par vous.");
    await requireMember(user.id, familyId);
    if (inFamily) {
      await db.membership.upsert({
        where: { userId_familyId: { userId: managedId, familyId } },
        create: { userId: managedId, familyId },
        update: {},
      });
    } else {
      await db.membership.deleteMany({ where: { userId: managedId, familyId } });
    }
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Pseudo d'un membre dans cette famille. Tout membre peut le changer ; vide = retour au prénom. */
export async function setNickname(familyId: string, userId: string, nickname: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await requireMember(user.id, familyId);
    await requireMember(userId, familyId);
    const n = z.string().trim().max(40, "40 caractères maximum.").parse(nickname);
    await db.membership.update({ where: { userId_familyId: { userId, familyId } }, data: { nickname: n || null } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e instanceof z.ZodError ? new Error(e.issues[0].message) : e);
  }
}

// ---------- Admin ----------

export async function renameFamily(familyId: string, name: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await requireAdmin(user.id, familyId);
    const parsed = nameSchema.parse(name);
    await db.family.update({ where: { id: familyId }, data: { name: parsed } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Titre et date de l'événement (admin). Changer la date relance le rappel J-7. Si le précédent est passé, il est d'abord archivé. */
export async function setEvent(familyId: string, name: string, isoDate: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await requireAdmin(user.id, familyId);
    const data = { eventName: eventNameSchema.parse(name), eventDate: parseEventDate(isoDate), reminderSentFor: null };
    // sinon les réservations et le tirage de l'événement passé suivraient dans le nouveau
    await closeEvent(familyId);
    await db.family.update({ where: { id: familyId }, data });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e instanceof z.ZodError ? new Error(e.issues[0].message) : e);
  }
}

export async function regenerateLink(familyId: string): Promise<ActionResult> {
  let slug = "";
  try {
    const user = await requireUser();
    await requireAdmin(user.id, familyId);
    const family = await db.family.findUniqueOrThrow({ where: { id: familyId } });
    slug = slugify(family.name);
    await db.family.update({ where: { id: familyId }, data: { slug } });
  } catch (e) {
    return fail(e);
  }
  redirect(`/f/${slug}`);
}

export async function setMemberRole(familyId: string, userId: string, role: "ADMIN" | "MEMBRE"): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await requireAdmin(user.id, familyId);
    const target = await db.user.findUniqueOrThrow({ where: { id: userId } });
    if (target.managedById) throw new Error("Un compte géré ne peut pas être admin.");
    if (role === "ADMIN" && !isVerified(target)) {
      throw new Error(mailEnabled() ? "Pour être admin, il faut un compte avec une adresse e-mail confirmée." : "Pour être admin, il faut un compte avec un mot de passe.");
    }
    if (role === "MEMBRE") {
      const admins = await db.membership.count({ where: { familyId, role: "ADMIN" } });
      if (admins <= 1) throw new Error("La famille doit garder au moins un admin.");
    }
    await db.membership.update({ where: { userId_familyId: { userId, familyId } }, data: { role } });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/**
 * Retirer quelqu'un de la famille (ex. un compte en double). Réservé aux admins.
 * Ses comptes gérés partent avec lui ; ses réservations dans la famille sont libérées.
 */
export async function removeMember(familyId: string, userId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await requireAdmin(user.id, familyId);
    if (userId === user.id) throw new Error("Pour vous retirer vous-même, utilisez « Quitter la famille ».");
    const target = await requireMember(userId, familyId);
    if (target.role === "ADMIN") {
      const admins = await db.membership.count({ where: { familyId, role: "ADMIN" } });
      if (admins <= 1) throw new Error("C'est le seul admin : nommez d'abord un autre admin.");
    }
    const managed = await db.user.findMany({ where: { managedById: userId }, select: { id: true } });
    const ids = [userId, ...managed.map((m) => m.id)];
    await db.$transaction(async (tx) => {
      await tx.membership.deleteMany({ where: { familyId, userId: { in: ids } } });
      await releaseParticipations(tx, familyId, ids);
    });
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

type Tx = Parameters<Parameters<typeof db.$transaction>[0]>[0];

/** Libère les réservations et participations de ces personnes sur les cadeaux de la famille. */
async function releaseParticipations(tx: Tx, familyId: string, userIds: string[]) {
  const parts = await tx.giftParticipant.findMany({
    where: { userId: { in: userIds }, gift: { familyId, archivedAt: null, deletedAt: null } },
    select: { giftId: true },
  });
  if (!parts.length) return;
  const giftIds = [...new Set(parts.map((p) => p.giftId))];
  await tx.giftParticipant.deleteMany({ where: { userId: { in: userIds }, giftId: { in: giftIds } } });
  await tx.gift.updateMany({ where: { id: { in: giftIds }, participants: { none: {} } }, data: { takeMode: "AUCUN" } });
}

/** Lien de réinitialisation à usage unique, valable 24 h, à envoyer soi-même par SMS. Ouvert à tous les membres, y compris pour un admin. */
export async function createResetLink(familyId: string, userId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await requireMember(user.id, familyId);
    await requireMember(userId, familyId);
    const target = await db.user.findUniqueOrThrow({ where: { id: userId } });
    if (target.managedById || !target.login) throw new Error("Ce compte n'a pas de mot de passe.");
    const token = randomToken();
    await db.passwordResetToken.create({
      data: { id: tokenDigest(token), userId, expiresAt: new Date(Date.now() + 24 * 3600_000) },
    });
    const base = process.env.APP_URL ?? "";
    return { ok: true, url: `${base}/reinitialiser/${token}` };
  } catch (e) {
    return fail(e);
  }
}

/** « Archiver les cadeaux » : l'admin n'attend pas l'archivage automatique. Seulement une fois l'événement passé. */
export async function archiveNow(familyId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await requireAdmin(user.id, familyId);
    const family = await db.family.findUniqueOrThrow({ where: { id: familyId }, select: { eventDate: true } });
    // déjà archivé entre-temps (autre admin, automatique) : rien à dire, la page se met à jour
    if (!(await closeEvent(familyId)) && !isEventOver(family.eventDate)) throw new Error("L'événement n'est pas encore passé.");
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** La popup « c'est rangé » a été vue : elle ne reviendra plus pour cet archivage. */
export async function markArchiveSeen(familyId: string, archiveId: string): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const archive = await db.eventArchive.findFirst({ where: { id: archiveId, familyId }, select: { id: true } });
    if (archive) await db.membership.updateMany({ where: { userId: user.id, familyId }, data: { archiveSeenId: archive.id } });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/**
 * L'admin ajoute quelqu'un avec juste un nom (compte invité, sans e-mail ni mot de passe).
 * La personne le reprend en arrivant par le lien : « Touchez votre nom ».
 */
export async function addGuestMember(familyId: string, firstName: string, lastName = ""): Promise<ActionResult> {
  try {
    const user = await requireUser();
    await requireAdmin(user.id, familyId);
    const first = z.string().trim().min(1, "Indiquez son prénom.").max(40).parse(firstName);
    const last = z.string().trim().max(40).parse(lastName) || null;
    const twin = await db.membership.findFirst({
      where: { familyId, user: { firstName: first, lastName: last } },
      select: { id: true },
    });
    if (twin) throw new Error(`${first} est déjà dans la famille : choisissez un nom un peu différent (« ${first} B. », « Tata ${first} »…).`);
    const added = await db.user.create({
      data: { firstName: first, lastName: last, guest: true, avatarColor: randomColor(), memberships: { create: { familyId } } },
      select: { memberships: { select: { family: { select: { name: true } } } } },
    });
    activity("arrivée", `${first} ajouté·e à ${added.memberships[0]?.family.name ?? "une famille"} par ${user.firstName}`);
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}
