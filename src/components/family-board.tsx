"use client";

import { listTitleProps } from "@/lib/script-metrics";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import type { PersonLite, VisibleGift } from "@/lib/visibility";
import { formatPrice } from "@/lib/format";
import { DownloadMenu } from "./download-menu";
import { InfoTip } from "./info-tip";
import { Avatar } from "./avatar";
import { GiftVisual, SourceBadge, statusOf, tintFor, type Status } from "./gift-ui";
import { AddGiftDialog } from "./gift-form";
import { GiftDialog, rejoin } from "./gift-dialog";
import { IconBookmark, IconChevronLeft, IconComment, IconGift, IconGrid, IconGroup, IconList, IconPlus, IconHidden, IconStar } from "./icons";
import { useAction } from "./toaster";
import { mentionLabels } from "@/lib/mentions";
import type { MentionPerson } from "./comment-box";
import { joinGroup, leaveGift, takeGift } from "@/app/actions/gifts";
import { setNickname } from "@/app/actions/family";
import { InlineEdit } from "./inline-edit";

export type Section = {
  person: PersonLite;
  isMe: boolean;
  /** La personne que j'ai tirée au Secret Santa : sa liste passe en premier, mise en valeur. */
  isSantaChild?: boolean;
  isManaged: boolean;
  managerName: string | null;
  /** Prénom + nom réels (le titre affiche le pseudo de la famille s'il y en a un). */
  realName: string;
  nickname: string | null;
  gifts: VisibleGift[];
};

type Props = {
  familyId: string;
  familySlug: string;
  viewerId: string;
  sections: Section[];
  openGiftId: string | null;
  /** Encart sur le côté (Secret Santa), en haut sur téléphone. */
  aside?: ReactNode;
};

/** Même calcul que le serveur : membres avec compte, hors destinataire ; puis on retire moi-même. */
function mentionPeople(sections: Section[], recipientId: string, meId: string): MentionPerson[] {
  const candidates = sections.filter((s) => !s.managerName && s.person.id !== recipientId).map((s) => s.person);
  const labels = mentionLabels(candidates);
  return labels
    .map((l) => ({ ...l, person: candidates.find((c) => c.id === l.id)! }))
    .filter((p) => p.id !== meId);
}

export function FamilyBoard({ familyId, familySlug, viewerId, sections, openGiftId, aside }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<"cards" | "list">("cards");
  const [adding, setAdding] = useState<string | null>(null);

  useEffect(() => {
    try {
      const m = localStorage.getItem("hl-mode");
      if (m === "list" || m === "cards") setMode(m);
      // Sur téléphone, sans choix enregistré : la liste, plus rapide à parcourir que de grandes cartes
      else if (matchMedia("(max-width: 639px)").matches) setMode("list");
    } catch {}
  }, []);
  function pickMode(m: "cards" | "list") {
    setMode(m);
    try {
      localStorage.setItem("hl-mode", m);
    } catch {}
  }

  const all = sections.flatMap((s) => s.gifts);
  const opened = openGiftId ? all.find((g) => g.id === openGiftId) ?? null : null;
  const openedSection = opened ? sections.find((s) => s.person.id === opened.recipientId) ?? null : null;
  // Fermer un cadeau ouvert d'ici revient en arrière : le bouton Retour ne le rouvre pas ensuite.
  // Arrivé directement dessus (notification, e-mail) : on remplace l'adresse, sans quitter la famille.
  const history = useRef<"direct" | "opened" | "closing">("direct");
  useEffect(() => {
    if (!openGiftId) history.current = "direct";
  }, [openGiftId]);
  const open = (id: string) => {
    if (openGiftId) return;
    history.current = "opened";
    router.push(`/f/${familySlug}?cadeau=${id}`, { scroll: false });
  };
  const close = () => {
    const how = history.current;
    if (how === "closing") return;
    history.current = "closing";
    if (how === "opened") router.back();
    else router.replace(`/f/${familySlug}`, { scroll: false });
  };

  // La barre des membres reste en haut : les listes s'arrêtent juste en dessous d'elle
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const o = new ResizeObserver(() => document.documentElement.style.setProperty("--bar-h", `${el.offsetHeight}px`));
    o.observe(el);
    return () => o.disconnect();
  }, []);

  return (
    <>
      <div className={aside ? "board board-with-aside" : "board"}>
      {aside && <aside className="board-aside" aria-label="Secret Santa">{aside}</aside>}
      <div className="board-main">
      {/* BARRE : les membres, puis à côté, cartes / liste. Elle reste en haut pendant le défilement. */}
      <div className="toolbar-row" ref={bar}>
      <div className="panel toolbar">
        <nav aria-label="Aller à la liste de" className="toolbar-people">
          {sections.map((s) => (
            <a key={s.person.id} className={s.isSantaChild ? "chip chip-sm chip-santa" : "chip chip-sm"} href={`#p-${s.person.id}`} title={s.isSantaChild ? "Votre Secret Santa" : undefined}>
              <Avatar person={s.person} size={26} />
              {s.isMe ? "Moi" : s.person.firstName}
              {s.isSantaChild && <IconGift size={14} stroke="#B8862A" />}
            </a>
          ))}
        </nav>
      </div>
        <div className="seg seg-sm" role="group" aria-label="Affichage">
          <button type="button" aria-pressed={mode === "cards"} onClick={() => pickMode("cards")} title="Cartes" aria-label="Cartes">
            <IconGrid /> <span className="seg-label">Cartes</span>
          </button>
          <button type="button" aria-pressed={mode === "list"} onClick={() => pickMode("list")} title="Liste" aria-label="Liste">
            <IconList /> <span className="seg-label">Liste</span>
          </button>
        </div>
      </div>

      {/* LISTES PAR PERSONNE */}
      <main className="flex flex-col gap-9 pt-3 sm:gap-12 sm:pt-5">
        {sections.map((s) => {
          const canWish = s.isMe || s.isManaged;
          // Déjà pris par quelqu'un d'autre : replié en bas de la liste
          const gone = s.gifts.filter((g) => statusOf(g).kind === "OTHER");
          const gifts = s.gifts.filter((g) => !gone.includes(g));
          const wishes = s.gifts.filter((g) => g.kind === "SOUHAIT").length;
          const ideas = s.gifts.length - wishes;
          const sub = s.isMe
            ? `${wishes} souhait${wishes > 1 ? "s" : ""}`
            : `${wishes} souhait${wishes > 1 ? "s" : ""}${ideas ? ` · ${ideas} idée${ideas > 1 ? "s" : ""} des autres` : ""}${s.managerName ? ` · compte géré par ${s.isManaged ? "vous" : s.managerName}` : ""}`;
          const plusLabel = canWish ? (s.isMe ? "Ajouter un souhait" : `Ajouter un souhait pour ${s.person.firstName}`) : `Proposer une idée pour ${s.person.firstName}`;
          const plusShort = canWish ? "Ajouter un souhait" : "Proposer une idée";
          const isAdding = adding === s.person.id;

          return (
            <section key={s.person.id} id={`p-${s.person.id}`} className={s.isSantaChild ? "anchor santa-zone flex flex-col gap-3 sm:gap-[18px]" : "anchor flex flex-col gap-3 sm:gap-[18px]"}>
              {s.isSantaChild && (
                <span className="santa-tag">
                  <IconGift size={15} stroke="currentColor" /> Votre Secret Santa
                </span>
              )}
              <div className="flex items-center justify-between gap-3 pb-2.5 sm:pb-3.5" style={{ borderBottom: "2px dotted #D9A93E" }}>
                <div className="flex min-w-0 items-center gap-3.5">
                  <Avatar person={s.person} size={56} style={{ fontSize: 18 }} />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    {s.isMe ? (
                      <h2 {...listTitleProps("Ma liste", 44, 220)}>Ma liste</h2>
                    ) : (
                      <InlineEdit
                        as="h2"
                        {...listTitleProps(s.nickname || s.person.firstName, 44, 220)}
                        value={s.nickname ?? ""}
                        display={s.person.firstName}
                        placeholder={s.realName.split(" ")[0]}
                        allowEmpty
                        label={`Changer le nom de ${s.realName} dans cette famille`}
                        success="Nom modifié pour toute la famille."
                        onSave={(v) => setNickname(familyId, s.person.id, v)}
                      />
                    )}
                    <span className="text-sm text-gris">
                      {s.isMe ? (
                        <>
                          <span className="hide-phone">Vous apparaissez comme </span>
                          <InlineEdit
                            className="font-semibold text-encre"
                            value={s.nickname ?? ""}
                            display={`« ${s.person.firstName} »`}
                            placeholder={s.realName.split(" ")[0]}
                            allowEmpty
                            label="Changer mon nom dans cette famille"
                            success="Nom modifié pour toute la famille."
                            onSave={(v) => setNickname(familyId, s.person.id, v)}
                          />{" "}
                          · {sub}
                          <InfoTip align="start">Chut ! Les réservations, commentaires et idées des autres sur vos souhaits vous restent cachés.</InfoTip>
                        </>
                      ) : (
                        <>
                          {s.nickname && <>{s.realName} · </>}
                          {sub}
                        </>
                      )}
                    </span>
                  </div>
                </div>
                {s.gifts.length > 0 && (
                  <button className="btn b-soft add-one" type="button" aria-label={plusLabel} title={plusLabel} onClick={() => setAdding(s.person.id)}>
                    <IconPlus /> <span className="hide-phone">{plusShort}</span>
                  </button>
                )}
              </div>


              <AddGiftDialog
                open={isAdding}
                onClose={() => setAdding(null)}
                familyId={familyId}
                recipientId={s.person.id}
                kind={canWish ? "SOUHAIT" : "IDEE"}
                existing={s.gifts.map((g) => ({ title: g.title, url: g.url }))}
                recipientName={s.person.firstName}
                title={canWish ? (s.isMe ? "Nouveau souhait" : `Nouveau souhait pour ${s.person.firstName}`) : `Une idée pour ${s.person.firstName}`}
                hint={canWish && s.isMe ? "Collez un lien : le titre, l'image et le prix se remplissent tout seuls. Toute la famille le verra." : `Collez un lien : le titre, l'image et le prix se remplissent tout seuls.`}
              />


              {s.gifts.length === 0 && (
                <button type="button" className="add-first" onClick={() => setAdding(s.person.id)}>
                  <IconPlus size={18} /> {plusLabel}
                </button>
              )}
              {gifts.length > 0 && <GiftSet gifts={gifts} mode={mode} onOpen={open} />}
              {gone.length > 0 && (
                <details className="gone">
                  <summary>
                    <IconChevronLeft size={14} /> Déjà réservé{gone.length > 1 ? "s" : ""} ({gone.length})
                  </summary>
                  <GiftSet gifts={gone} mode={mode} onOpen={open} />
                </details>
              )}
            </section>
          );
        })}
        <div className="flex justify-center pt-2">
          <DownloadMenu familySlug={familySlug} />
        </div>
      </main>
      </div>
      </div>

      {opened && openedSection && (
        <GiftDialog
          gift={opened}
          owner={openedSection.person}
          ownerIsMe={openedSection.isMe}
          onClose={close}
          meId={viewerId}
          people={mentionPeople(sections, opened.recipientId, viewerId)}
        />
      )}
      {openGiftId && !opened && <MissingGift onClose={close} />}
    </>
  );
}

function GiftSet({ gifts, mode, onOpen }: { gifts: VisibleGift[]; mode: "cards" | "list"; onOpen: (id: string) => void }) {
  return mode === "cards" ? (
    <div className="grid gap-[18px]" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(min(210px,100%),1fr))" }}>
      {gifts.map((g) => (
        <GiftCard key={g.id} gift={g} onOpen={() => onOpen(g.id)} />
      ))}
    </div>
  ) : (
    <div className="flex flex-col gap-2">
      {gifts.map((g) => (
        <GiftRow key={g.id} gift={g} onOpen={() => onOpen(g.id)} />
      ))}
    </div>
  );
}

function MissingGift({ onClose }: { onClose: () => void }) {
  return (
    <div className="veil" onClick={onClose}>
      <div className="modal max-w-[460px] p-8" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <h2 className="font-display m-0 mb-2 text-2xl font-bold">Ce cadeau n&apos;est plus là</h2>
        <p className="m-0 mb-5 text-gris">Il a peut-être été retiré, déplacé ou archivé.</p>
        <button className="btn b-soft" onClick={onClose}>Fermer</button>
      </div>
    </div>
  );
}

// ---------- Actions rapides communes aux cartes et aux lignes ----------

const STATUS_LABEL = { A_ACHETER: "à faire", ACHETE: "géré ✓", EMBALLE: "géré ✓" } as const;

function QuickActions({ gift, st, compact }: { gift: VisibleGift; st: Status; compact?: boolean }) {
  const { pending, run } = useAction();
  if (!gift.can.take || st.kind === "HIDDEN") return null;
  return (
    <>
      {st.kind === "FREE" && (
        <>
          <button className="btn b-go" type="button" disabled={pending} style={compact ? undefined : { flex: 1 }} onClick={() => run(() => takeGift(gift.id, "SEUL"), "Réservé ! C'est dans votre hotte.", undefined, { run: () => leaveGift(gift.id) })}>
            {!compact && <IconBookmark />} Réserver
          </button>
          <button
            className={`btn b-gold${compact ? " hide-phone" : " b-icon"}`}
            type="button"
            disabled={pending}
            aria-label="Offrir à plusieurs"
            title="Offrir à plusieurs"
            onClick={() => run(() => takeGift(gift.id, "A_PLUSIEURS"), "Cadeau à plusieurs lancé.", undefined, { run: () => leaveGift(gift.id) })}
          >
            {compact ? "À plusieurs" : <IconGroup size={18} />}
          </button>
        </>
      )}
      {st.kind === "MINE" && (
        <button className={`btn b-quiet${compact ? " hide-phone" : ""}`} type="button" disabled={pending} onClick={() => run(() => leaveGift(gift.id), "Réservation annulée.", undefined, { run: () => takeGift(gift.id, "SEUL") })}>
          {compact ? "Annuler" : "Annuler ma réservation"}
        </button>
      )}
      {st.kind === "GROUP" && !st.mine && (
        <button className="btn b-gold" type="button" disabled={pending} style={compact ? undefined : { flex: 1 }} onClick={() => run(() => joinGroup(gift.id), "Vous participez ! C'est dans votre hotte.", undefined, { run: () => leaveGift(gift.id) })}>
          Participer
        </button>
      )}
      {st.kind === "GROUP" && st.mine && (
        <button className={`btn b-quiet${compact ? " hide-phone" : ""}`} type="button" disabled={pending} onClick={() => run(() => leaveGift(gift.id), "Vous ne participez plus.", undefined, { run: () => rejoin(gift.id) })}>
          Ne plus participer
        </button>
      )}
    </>
  );
}

function GiftCard({ gift, onOpen }: { gift: VisibleGift; onOpen: () => void }) {
  const st = statusOf(gift);
  const taken = st.kind === "OTHER" || st.kind === "MINE";
  const nb = gift.secret?.comments.length ?? 0;
  return (
    <article className={`card gift-card${taken ? " taken" : ""}${gift.kind === "IDEE" ? " discret" : ""}${/^https?:/.test(gift.imageUrl ?? "") ? "" : " no-photo"}`}>
      <button className="open" type="button" onClick={onOpen} aria-label={`Ouvrir : ${gift.title}`}>
        <GiftVisual gift={gift} taken={taken}>
          <SourceBadge site={gift.siteOrigin} />
          {gift.kind === "IDEE" && (
            <span className="idea idea-discret" title={`Idée discrète : invisible pour la personne`}>
              <IconHidden size={13} /> Discret{gift.ideaBy ? ` · ${gift.ideaBy.firstName}` : ""}
            </span>
          )}
          {st.kind === "OTHER" && <span className="band" style={{ background: "#8A1C26", color: "#FFF9EE" }}>Réservé par {st.by}</span>}
          {st.kind === "MINE" && <span className="band" style={{ background: "#1E6B47", color: "#FFF9EE" }}>Réservé par vous · {STATUS_LABEL[gift.secret!.myStatus ?? "A_ACHETER"]}</span>}
          {st.kind === "GROUP" && <span className="band" style={{ background: "#FFCB2E", color: "#4A1209" }}>À plusieurs · {st.people}{st.mine ? ` · ${STATUS_LABEL[gift.secret!.myStatus ?? "A_ACHETER"]}` : ""}</span>}
          {gift.isNew && <span className="idea" style={{ background: "#CF2B35", left: gift.kind === "IDEE" ? 10 : undefined, right: gift.kind === "IDEE" ? undefined : 10, top: gift.kind === "IDEE" ? 40 : 10 }}>Nouveau</span>}
        </GiftVisual>
        <span className="gift-info">
          <span className="flex items-start justify-between gap-2">
            <span className="line-clamp-2 text-base leading-[1.35] font-semibold">{gift.title}</span>
            {nb > 0 && (
              <span className="cm" title={`${nb} commentaire${nb > 1 ? "s" : ""}`} aria-label={`${nb} commentaire${nb > 1 ? "s" : ""}`}>
                <IconComment size={17} /> {nb}
              </span>
            )}
          </span>
          {gift.description && <span className="gift-desc">{gift.description}</span>}
          <span className="flex items-center justify-between gap-2">
            {gift.price && <span className="tag">{formatPrice(gift.price)}</span>}
            {gift.favorite && <span className="fav-badge"><IconStar size={12} /> Coup de cœur</span>}
          </span>
          {gift.secret?.changedSinceMine && <span className="text-xs font-semibold text-[#8A6516]">Modifié depuis votre réservation</span>}
        </span>
      </button>
      {gift.can.take && st.kind !== "HIDDEN" && (
        <div className="flex gap-2 px-3.5 pb-3.5">
          <QuickActions gift={gift} st={st} />
          {st.kind === "OTHER" && (
            <button className="btn b-soft" type="button" onClick={onOpen} style={{ flex: 1 }}>
              Voir les détails
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function GiftRow({ gift, onOpen }: { gift: VisibleGift; onOpen: () => void }) {
  const st = statusOf(gift);
  const nb = gift.secret?.comments.length ?? 0;
  const meta = [
    gift.siteOrigin,
    gift.kind === "IDEE" && gift.ideaBy ? `Idée de ${gift.ideaBy.firstName}` : null,
    gift.favorite ? "Coup de cœur" : null,
    gift.secret?.changedSinceMine ? "Modifié depuis votre réservation" : null,
  ]
    .filter(Boolean)
    .join(" · ");
  const tint = tintFor(gift.id);
  const done = gift.secret?.myStatus != null && gift.secret.myStatus !== "A_ACHETER";
  return (
    <div className={`row${gift.kind === "IDEE" ? " discret" : ""}`}>
      <button className="rowopen" type="button" onClick={onOpen}>
        <GiftVisual gift={gift} iconSize={32} className="ph" style={{ width: 56, height: 56, aspectRatio: "1", borderRadius: 12, flex: "none", background: gift.imageUrl ? "#fff" : tint.bg }} />
        <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
          <span className="flex flex-wrap items-center gap-2">
            <span className="rt text-base font-semibold">{gift.title}</span>
            {gift.kind === "IDEE" && (
              <span className="pill idea-discret" style={{ minHeight: 22, fontSize: 11, padding: "0 8px", gap: 4 }} title="Idée discrète : invisible pour la personne">
                <IconHidden size={11} /> Discret
              </span>
            )}
            {gift.isNew && <span className="pill" style={{ background: "#CF2B35", color: "#FFF9EE", minHeight: 22, fontSize: 11, padding: "0 8px" }}>Nouveau</span>}
            {nb > 0 && (
              <span className="cm">
                <IconComment size={12} />
                {nb}
              </span>
            )}
          </span>
          {meta && <span className="text-[13px] text-gris">{meta}</span>}
          {st.kind === "GROUP" && !st.mine && <span className="only-phone text-[13px] font-semibold text-[#6E500F]">À plusieurs · {st.people}</span>}
          {gift.price && <span className="only-phone text-[13px] font-bold text-[#5C4214]">{formatPrice(gift.price)}</span>}
        </span>
        {gift.price && <span className="tag hide-phone">{formatPrice(gift.price)}</span>}
      </button>
      {st.kind !== "HIDDEN" && (
        <div className="row-actions">
          {st.kind === "OTHER" && <span className="pill" style={{ background: "#F6DCDD", color: "#7E1621" }}><span className="hide-phone">Réservé</span> par {st.by}</span>}
          {st.kind === "GROUP" && st.mine && <span className="pill only-phone" style={{ background: "#DCEDE2", color: "#14492F" }}>{done ? "Géré ✓" : "Avec vous"}</span>}
          {st.kind === "GROUP" && <span className="pill hide-phone" style={{ background: "#F6E7C1", color: "#5C4214" }}>À plusieurs · {st.people}</span>}
          {st.kind === "MINE" && <span className="pill" style={{ background: "#DCEDE2", color: "#14492F" }}><span className="hide-phone">Réservé par vous · {STATUS_LABEL[gift.secret!.myStatus ?? "A_ACHETER"]}</span><span className="only-phone">{done ? "Géré ✓" : "Par vous"}</span></span>}
          <QuickActions gift={gift} st={st} compact />
        </div>
      )}
    </div>
  );
}

