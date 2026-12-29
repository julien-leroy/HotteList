import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { getCurrentUser, isVerified } from "@/lib/auth";
import { claimableMembers, loadVisibleGifts, personSelect } from "@/lib/queries";
import { FestiveHeader, HeroTitle } from "@/components/festive";
import { IconChevronLeft, IconStar } from "@/components/icons";
import { FamilyBoard, type Section } from "@/components/family-board";
import { FamilySettings } from "@/components/family-settings";
import { EventOver, NextEvent } from "@/components/event-over";
import { InvitePage, JoinPage } from "@/components/invite";
import { SantaAside } from "@/components/santa";
import { mailEnabled } from "@/lib/mail";
import { ShareButton } from "@/components/share-button";
import { InviteCard } from "@/components/invite-card";
import { GuestBanner } from "@/components/guest-banner";
import { RememberFamily } from "@/components/recent-families";
import { FamilyNameEdit } from "@/components/family-name-edit";
import Link from "next/link";
import { daysUntil, defaultEventDate, isEventOver, parisDay } from "@/lib/utils";
import { archiveDate, isArchiveDue, isChristmas } from "@/lib/event-cycle";
import { closeEvent } from "@/lib/event-archive";
import { eventDay, plural } from "@/lib/format";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ cadeau?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const f = await db.family.findUnique({ where: { slug }, select: { name: true } });
  return { title: f?.name ?? "Famille" };
}

export default async function FamilyPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { cadeau } = await searchParams;
  // Le serveur s'en charge toutes les heures ; ici, pour ne jamais afficher un événement qui devrait déjà être archivé
  const due = await db.family.findUnique({ where: { slug }, select: { id: true, eventDate: true } });
  if (due && isArchiveDue(due.eventDate)) await closeEvent(due.id);
  const family = await db.family.findUnique({
    where: { slug },
    include: {
      createdBy: { select: personSelect },
      memberships: {
        include: { user: { select: { ...personSelect, managedById: true, guest: true } } },
        orderBy: { joinedAt: "asc" },
      },
    },
  });
  if (!family) notFound();

  const user = await getCurrentUser();
  if (!user)
    return (
      <>
        <RememberFamily slug={family.slug} name={family.name} />
        <InvitePage family={family} claimable={await claimableMembers(family.id)} />
      </>
    );

  const me = family.memberships.find((m) => m.userId === user.id);
  if (!me) {
    const managed = await db.user.findMany({ where: { id: { in: user.managedIds } }, select: personSelect });
    return <JoinPage family={family} user={user} managed={managed} />;
  }

  const isAdmin = me.role === "ADMIN";
  // Qui peut être nommé admin (compte complet) ou recevoir un lien « mot de passe oublié » (a un identifiant)
  const accounts = await db.user.findMany({
    where: { id: { in: family.memberships.map((m) => m.userId) } },
    select: { id: true, guest: true, managedById: true, emailVerifiedAt: true, passwordHash: true, login: true },
  });
  const canBeAdmin = new Set(accounts.filter((a) => isVerified(a)).map((a) => a.id));
  const hasLogin = new Set(accounts.filter((a) => a.login).map((a) => a.id));

  // Badge « Nouveau » : comparé à la visite précédente. Une « visite » se renouvelle après 1 h d'absence,
  // pour que les badges ne disparaissent pas au premier clic.
  const now = new Date();
  let since = me.prevSeenAt;
  if (!me.lastSeenAt || now.getTime() - me.lastSeenAt.getTime() > 3600_000) {
    since = me.lastSeenAt;
    await db.membership.update({ where: { id: me.id }, data: { prevSeenAt: me.lastSeenAt, lastSeenAt: now } });
  }
  const gifts = await loadVisibleGifts(user, family.id, undefined, since);

  // Tirage au sort : je ne charge que MON tirage
  const santa = await db.secretSanta.findFirst({
    where: { familyId: family.id },
    include: { assignments: { select: { giverId: true, revealedAt: true } } },
  });
  const myDraw = santa
    ? await db.secretSantaAssignment.findUnique({
        where: { santaId_giverId: { santaId: santa.id, giverId: user.id } },
        include: { receiver: { select: personSelect } },
      })
    : null;
  const archivedCount = await db.gift.count({ where: { familyId: family.id, archivedAt: { not: null }, deletedAt: null } });

  // Moi d'abord, puis mes comptes gérés, puis les autres dans l'ordre d'arrivée
  // Pseudo de chacun dans cette famille (sinon son prénom)
  const nick = new Map(family.memberships.filter((m) => m.nickname).map((m) => [m.userId, m.nickname!]));
  const shown = (u: { id: string; firstName: string; lastName: string | null }) => (nick.has(u.id) ? nick.get(u.id)! : u.firstName);
  // Secret Santa : la personne que j'ai tirée passe en premier, puis moi, mes comptes gérés, les autres
  // (seulement une fois découverte : avant, le nom ne quitte pas le serveur)
  const santaChild = family.santaMode && myDraw?.revealedAt ? myDraw.receiverId : null;
  const rank = (id: string) => (id === santaChild ? -1 : id === user.id ? 0 : user.managedIds.includes(id) ? 1 : 2);
  // Ceux qui n'ont encore aucun souhait passent après ceux qui en ont (sauf moi : c'est là que j'ajoute les miens)
  const hasWishes = new Set(gifts.filter((g) => g.kind === "SOUHAIT").map((g) => g.recipientId));
  const empty = (id: string) => (id !== user.id && id !== santaChild && !hasWishes.has(id) ? 1 : 0);
  const members = family.memberships.slice().sort((a, b) => empty(a.userId) - empty(b.userId) || rank(a.userId) - rank(b.userId));
  const sections: Section[] = members.map((m) => ({
    person: { id: m.user.id, firstName: shown(m.user), lastName: m.nickname ? null : m.user.lastName, avatarColor: m.user.avatarColor, avatar: m.user.avatar, avatarBg: m.user.avatarBg },
    realName: [m.user.firstName, m.user.lastName].filter(Boolean).join(" "),
    nickname: m.nickname,
    isMe: m.userId === user.id,
    isSantaChild: m.userId === santaChild,
    isManaged: user.managedIds.includes(m.userId),
    managerName: m.user.managedById
      ? (() => {
          const mgr = family.memberships.find((x) => x.userId === m.user.managedById)?.user;
          return mgr ? shown(mgr) : null;
        })()
      : null,
    gifts: gifts.filter((g) => g.recipientId === m.userId),
  }));

  // Participants possibles au Secret Santa : les membres qui ont leur propre compte
  const santaCandidates = family.memberships
    .filter((m) => !m.user.managedById)
    .map((m) => ({ id: m.user.id, firstName: shown(m.user), lastName: m.nickname ? null : m.user.lastName, avatarColor: m.user.avatarColor, avatar: m.user.avatar, avatarBg: m.user.avatarBg }));

  const drawnOn = santa ? santa.createdAt.toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" }) : null;

  const wishCount = gifts.filter((g) => g.kind === "SOUHAIT").length;
  const over = isEventOver(family.eventDate);
  const days = daysUntil(family.eventDate);

  // Déjà archivé et pas reconduit (autre que Noël) : le prochain événement reste à choisir
  const closed =
    over && (await db.eventArchive.count({ where: { familyId: family.id, eventDay: parisDay(family.eventDate) } })) > 0;

  // Entre deux événements : pas d'encart « Lancer le tirage » pendant des mois (les Réglages le permettent toujours)
  const santaAsleep = closed || (!santa && archivedCount > 0 && days > 90);

  const appUrl = (process.env.APP_URL ?? "").replace(/\/$/, "");
  const inviteUrl = `${appUrl}/f/${family.slug}`;
  // Personne d'autre que son créateur (et ses comptes gérés) : on met l'invitation en avant
  const isNew = family.memberships.filter((m) => !m.user.managedById).length <= 1;
  const myManaged = await db.user.findMany({ where: { id: { in: user.managedIds } }, select: personSelect });

  // Réglages de la famille, membres compris : une seule fenêtre
  const settingsProps = {
    family: { id: family.id, slug: family.slug, name: family.name, eventName: family.eventName, eventDate: parisDay(family.eventDate) },
    today: parisDay(new Date()),
    isAdmin: isAdmin,
    meId: user.id,
    members: family.memberships.map((m) => ({
                  id: m.user.id,
                  firstName: m.user.firstName,
                  lastName: m.user.lastName,
                  nickname: m.nickname,
                  avatarColor: m.user.avatarColor,
                  avatar: m.user.avatar,
                  avatarBg: m.user.avatarBg,
                  role: m.role as "ADMIN" | "MEMBRE",
                  managed: Boolean(m.user.managedById),
                  guest: !m.user.managedById && !canBeAdmin.has(m.user.id),
                  canBeAdmin: canBeAdmin.has(m.user.id),
                  hasLogin: hasLogin.has(m.user.id),
                })),
    myManaged: myManaged.map((p) => ({ ...p, inFamily: family.memberships.some((m) => m.userId === p.id) })),
    santa: isAdmin
                    ? {
                        mode: family.santaMode,
                        memberCount: santaCandidates.length,
                        current: santa
                          ? { budget: santa.budget, total: santa.assignments.length, revealed: santa.assignments.filter((a) => a.revealedAt).length, drawnOn: drawnOn! }
                          : null,
                      }
                    : null,
  };

  return (
    <div className="min-h-screen bg-creme">
      <FestiveHeader user={user} current="familles" tone="bordeaux" compact>
        <div className="flex flex-wrap items-end justify-between gap-7 pb-0">
          <div className="flex min-w-0 flex-col gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Link href="/familles" className="hero-back">
                <IconChevronLeft size={16} /> Mes familles
              </Link>
              <span className="inline-flex items-center gap-2 text-[15px] font-semibold text-ivoire">
                <IconStar className="text-or-clair" />
                {closed ? "Prochain événement à choisir" : over ? `${family.eventName} : terminé` : days === 0 ? `${family.eventName} : c'est le grand jour !` : `${family.eventName} · ${eventDay(family.eventDate)} · J-${days}`}
              </span>
              <span className="hide-phone text-[15px] hero-soft">
                ·{" "}
                {plural(family.memberships.length, "membre", "membres")} · {plural(wishCount, "souhait", "souhaits")}
              </span>
            </div>
            <HeroTitle size={64} text={family.name}>
              {isAdmin ? <FamilyNameEdit familyId={family.id} name={family.name} /> : family.name}
            </HeroTitle>
          </div>
          <div className="flex min-w-0 flex-[0_1_440px] flex-col gap-2">
            {/* Famille toute neuve : le lien est dans l'encart « Invitez votre famille », pas en double ici */}
            <div className="flex flex-wrap gap-2 lg:justify-end">
              {!isNew && <ShareButton url={inviteUrl} familyName={family.name} />}
              {archivedCount > 0 && (
                <Link className="btn b-light" href={`/f/${family.slug}/archives`} style={{ minHeight: 40 }}>
                  Années passées
                </Link>
              )}
              <FamilySettings {...settingsProps} />
            </div>
          </div>
        </div>
      </FestiveHeader>

      <RememberFamily slug={family.slug} name={family.name} />
      {!user.verified && <GuestBanner next={`/f/${family.slug}`} mail={mailEnabled()} />}

      {/* Famille toute neuve (personne d'autre que son créateur et ses comptes gérés) : l'invitation en grand */}
      {isNew && (
        <div className="mx-auto w-full max-w-[1240px] px-4 pt-5 sm:px-6">
          <InviteCard url={inviteUrl} familyName={family.name} eventName={family.eventName} />
        </div>
      )}

      {over && !closed && <EventOver familyId={family.id} isAdmin={isAdmin} christmas={isChristmas(family.eventName, family.eventDate)} eventName={family.eventName} archivedOn={eventDay(archiveDate(family.eventDate))} />}
      {closed && <NextEvent familyId={family.id} isAdmin={isAdmin} christmas={parisDay(defaultEventDate())} today={parisDay(new Date())} />}

      <FamilyBoard
        familyId={family.id}
        familySlug={family.slug}
        viewerId={user.id}
        sections={sections}
        openGiftId={cadeau ?? null}
        aside={
          // Encart Secret Santa : seulement si l'option est activée (à la création ou dans les Réglages)
          family.santaMode && !santaAsleep ? (
            <SantaAside
              familyId={family.id}
              isAdmin={isAdmin}
              memberCount={santaCandidates.length}
              pool={santaCandidates.filter((c) => c.id !== user.id && santa?.assignments.some((a) => a.giverId === c.id))}
              state={
                !santa
                  ? { kind: "none" }
                  : !myDraw
                    ? { kind: "outside" }
                    : !myDraw.revealedAt
                      ? { kind: "toDiscover" }
                      : {
                          kind: "revealed",
                          receiver: { ...myDraw.receiver, firstName: shown(myDraw.receiver), lastName: nick.has(myDraw.receiver.id) ? null : myDraw.receiver.lastName },
                          wishes: gifts.filter((g) => g.recipientId === myDraw.receiverId && g.kind === "SOUHAIT").length,
                        }
              }
              budget={santa?.budget ?? null}
              drawnOn={drawnOn}
            />
          ) : null
        }
      />
    </div>
  );
}
