"use client";

import { formatPrice } from "@/lib/format";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { CourseItem, CoursesData } from "@/lib/courses";
import { COURSES_DATA_KEY, COURSES_PENDING_KEY, forgetOfflineCourses } from "@/lib/offline-courses";
import { priceValue } from "./price";
import { Avatar } from "./avatar";
import { GiftVisual } from "./gift-ui";
import { IconExternal } from "./icons";

// Liste de courses « dégainée » : cocher ce qu'on a géré, voir ce qui reste.
// Gardée sur l'appareil (localStorage) pour s'afficher tout de suite, même sans réseau ;
// les coches faites hors ligne attendent dans « hl-courses-pending » et partent au retour du réseau.

const DATA_KEY = COURSES_DATA_KEY;
const PENDING_KEY = COURSES_PENDING_KEY;
type Pending = Record<string, boolean>;

function read<T>(key: string): T | null {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

/** Session terminée (déconnecté ailleurs) : on efface et on renvoie vers la connexion. */
function gone() {
  forgetOfflineCourses();
  location.replace("/connexion?next=%2Fcourses");
}

/** Ma part : prix entier seul, divisé par le nombre de participants à plusieurs. */
function myShare(i: CourseItem) {
  const v = priceValue(i.price);
  if (v == null) return null;
  return i.group ? v / (i.others.length + 1) : v;
}
const euros = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: n % 1 ? 2 : 0 });

export function ShoppingList({ initial }: { initial: CoursesData }) {
  const [data, setData] = useState(initial);
  const [pending, setPending] = useState<Pending>({});
  const [offline, setOffline] = useState(false);
  // Cadeau tout juste coché : il reste un instant en place, coche visible, avant de descendre
  const [leaving, setLeaving] = useState<Set<string>>(new Set());
  const busy = useRef(false);
  const again = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const sync = useCallback(async () => {
    if (busy.current) {
      again.current = true;
      return;
    }
    busy.current = true;
    try {
      const sent = read<Pending>(PENDING_KEY) ?? {};
      const changes = Object.entries(sent).map(([giftId, done]) => ({ giftId, done }));
      if (changes.length) {
        const r = await fetch("/api/courses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ changes }) });
        if (r.status === 401) return gone();
        if (!r.ok) throw new Error();
        const now = read<Pending>(PENDING_KEY) ?? {};
        for (const [k, v] of Object.entries(sent)) if (now[k] === v) delete now[k];
        write(PENDING_KEY, now);
        setPending(now);
      }
      const r = await fetch("/api/courses", { cache: "no-store" });
      if (r.status === 401) return gone();
      if (!r.ok) throw new Error();
      const fresh = (await r.json()) as CoursesData;
      write(DATA_KEY, fresh);
      setData(fresh);
      setOffline(false);
    } catch {
      setOffline(true);
    } finally {
      busy.current = false;
      if (again.current) {
        again.current = false;
        void sync();
      }
    }
  }, []);

  useEffect(() => {
    // 1. Ce que l'appareil a de plus récent s'affiche tout de suite
    const cached = read<CoursesData>(DATA_KEY);
    if (cached && cached.userId === initial.userId) {
      if (cached.at > initial.at) setData(cached);
      setPending(read<Pending>(PENDING_KEY) ?? {});
    } else {
      write(PENDING_KEY, {}); // autre compte sur cet appareil : on repart de zéro
    }
    if (!cached || cached.userId !== initial.userId || initial.at > cached.at) write(DATA_KEY, initial);

    // 2. Puis on se met à jour, et à chaque retour du réseau ou de l'appli
    void sync();
    const onVisible = () => document.visibilityState === "visible" && void sync();
    const onOnline = () => void sync();
    const onOffline = () => setOffline(true);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", onVisible);

    // 3. Le service worker garde la page et ses fichiers pour l'ouvrir sans réseau
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => {
          const urls = performance
            .getEntriesByType("resource")
            .map((e) => e.name)
            .filter((u) => u.startsWith(location.origin + "/_next/static/"));
          reg.active?.postMessage({ type: "keep", page: "/courses", urls });
        })
        .catch(() => {});
    }
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [initial, sync]);

  const items = useMemo(() => data.items.map((i) => (i.giftId in pending ? { ...i, done: pending[i.giftId] } : i)), [data, pending]);

  function toggle(i: CourseItem) {
    const done = !i.done;
    const next = { ...(read<Pending>(PENDING_KEY) ?? {}), [i.giftId]: done };
    write(PENDING_KEY, next);
    setPending(next);
    navigator.vibrate?.(12);
    if (done) {
      setLeaving((s) => new Set(s).add(i.giftId));
      setTimeout(() => setLeaving((s) => { const n = new Set(s); n.delete(i.giftId); return n; }), 650);
    }
    // Plusieurs coches rapides partent ensemble
    clearTimeout(timer.current);
    timer.current = setTimeout(() => void sync(), 400);
  }

  // Les cadeaux d'une même personne restent ensemble
  const order = new Map<string, number>();
  for (const i of items) if (!order.has(i.recipient.id)) order.set(i.recipient.id, order.size);
  const sorted = [...items].sort((a, b) => order.get(a.recipient.id)! - order.get(b.recipient.id)!);
  const todo = sorted.filter((i) => !i.done || leaving.has(i.giftId));
  const done = sorted.filter((i) => i.done && !leaving.has(i.giftId));
  const doneCount = items.filter((i) => i.done).length;
  const left = items.filter((i) => !i.done).reduce((s, i) => s + (myShare(i) ?? 0), 0);
  const waiting = Object.keys(pending).length;

  const people = new Map<string, { person: CourseItem["recipient"]; list: CourseItem[] }>();
  for (const i of sorted) {
    const g = people.get(i.recipient.id) ?? { person: i.recipient, list: [] };
    g.list.push(i);
    people.set(i.recipient.id, g);
  }

  return (
    <>
      {/* Où j'en suis, en une ligne */}
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <span className="text-[15px] font-bold text-encre">
            {items.length ? `${doneCount} sur ${items.length} géré${doneCount > 1 ? "s" : ""}` : "Rien à gérer"}
          </span>
          <span className="flex items-center gap-2 text-[13px] text-gris">
            {(offline || waiting > 0) && (
              <span className="rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: "#EDE6D6", color: "#5C4214" }}>
                {offline ? "Hors ligne" : "Envoi…"}
                {offline && waiting > 0 ? ` · ${waiting} en attente` : ""}
              </span>
            )}
            {left > 0 && <span>reste ≈ {euros(left)}</span>}
          </span>
        </div>
        {items.length > 0 && (
          <div className="h-1.5 overflow-hidden rounded-full" style={{ background: "#E3D6BA" }} aria-hidden="true">
            <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${(doneCount / items.length) * 100}%`, background: "#2E7D52" }} />
          </div>
        )}
      </div>

      {data.draws.map((d) => (
        <Link
          key={d.key}
          href={d.receiver ? `/f/${d.family.slug}#p-${d.receiver.id}` : `/f/${d.family.slug}`}
          className="rounded-[14px] px-4 py-2.5 text-[14px] text-encre no-underline"
          style={{ background: "#FFF4E0", border: "2px dashed #D9A93E" }}
        >
          <strong>Secret Santa</strong> · {d.family.name} :{" "}
          {d.receiver ? <>vous offrez à <strong>{d.receiver.firstName}</strong>{d.budget ? ` (${formatPrice(d.budget)})` : ""}</> : <span className="underline">découvrir à qui vous offrez</span>}
        </Link>
      ))}

      {items.length === 0 ? (
        <div className="panel flex flex-col gap-1.5 p-5">
          <strong className="text-encre">Rien pour l&apos;instant</strong>
          <span className="text-[14px] text-gris">
            Les cadeaux que vous réservez apparaissent ici. <Link href="/familles">Mes familles</Link>
          </span>
        </div>
      ) : (
        <>
          {/* À FAIRE */}
          <ul className="m-0 flex list-none flex-col gap-2 p-0">
            {todo.map((i) => (
              <Row key={i.giftId} item={i} onToggle={toggle} />
            ))}
            {todo.length === 0 && (
              <li className="panel flex items-center gap-3 p-4 font-bold" style={{ color: "#1E6B47" }}>
                <Check on size={28} /> Tout est géré !
              </li>
            )}
          </ul>

          {/* GÉRÉ */}
          {done.length > 0 && (
            <details className="group">
              <summary className="cursor-pointer list-none py-1 text-[14px] font-bold text-gris select-none">
                <span className="inline-block transition-transform group-open:rotate-90">›</span> Géré ({done.length})
              </summary>
              <ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
                {done.map((i) => (
                  <Row key={i.giftId} item={i} onToggle={toggle} />
                ))}
              </ul>
            </details>
          )}

          {/* RAPPEL PAR PERSONNE */}
          <section className="mt-3 flex flex-col gap-3">
            <h2 className="m-0 text-[13px] font-bold tracking-wide text-gris-clair uppercase">Par personne</h2>
            <div className="grid gap-2.5" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(min(260px,100%),1fr))" }}>
              {[...people.values()].map(({ person, list }) => {
                const n = list.filter((i) => i.done).length;
                return (
                  <div key={person.id} className="panel flex flex-col gap-2 px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar person={person} size={30} />
                      <strong className="flex-1 truncate text-encre">{person.firstName}</strong>
                      <span className="text-[13px] font-semibold" style={{ color: n === list.length ? "#1E6B47" : "#6B6B5E" }}>
                        {n}/{list.length}
                      </span>
                    </div>
                    <ul className="m-0 flex list-none flex-col gap-1 p-0 text-[14px]">
                      {list.map((i) => (
                        <li key={i.giftId} className="flex items-center gap-2">
                          <Check on={i.done} size={14} />
                          <Link
                            href={`/f/${i.family.slug}?cadeau=${i.giftId}`}
                            className="min-w-0 flex-1 truncate no-underline"
                            style={{ color: i.done ? "#8A8A7E" : "#1F3A2C" }}
                          >
                            {i.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </>
  );
}

function Row({ item: i, onToggle }: { item: CourseItem; onToggle: (i: CourseItem) => void }) {
  const share = myShare(i);
  return (
    <li
      className="flex items-center gap-1 rounded-[14px] border transition-colors duration-300"
      style={{ background: i.done ? "#EEF5F0" : "#FFFDF7", borderColor: i.done ? "#C9DFD0" : "#E3D6BA" }}
    >
      {/* Toute la ligne coche : facile au pouce */}
      <button
        type="button"
        role="checkbox"
        aria-checked={i.done}
        onClick={() => onToggle(i)}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 border-0 bg-transparent py-2.5 pr-1 pl-3 text-left"
      >
        <Check on={i.done} size={26} />
        <GiftVisual gift={{ id: i.giftId, imageUrl: i.imageUrl, title: i.title }} iconSize={20} style={{ width: 40, height: 40, aspectRatio: "1", borderRadius: 10, flex: "none", opacity: i.done ? 0.55 : 1 }} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className="line-clamp-2 text-[15px] leading-snug font-semibold"
            style={{ color: i.done ? "#7D8A80" : "#1F3A2C", textDecoration: i.done ? "line-through" : undefined }}
          >
            {i.title}
          </span>
          <span className="flex min-w-0 items-center gap-1.5 text-[12.5px] text-gris">
            <Avatar person={i.recipient} size={18} />
            <span className="truncate">
              {i.recipient.firstName}
              {i.group ? ` · à plusieurs${i.others.length ? ` avec ${i.others.join(", ")}` : ""}` : ""}
            </span>
          </span>
          {i.changedSinceMine && !i.done && <span className="text-[12px] font-semibold text-[#8A6516]">Modifié depuis votre réservation</span>}
        </span>
        {share != null && (
          <span className="shrink-0 text-[14px] font-bold whitespace-nowrap" style={{ color: i.done ? "#8A8A7E" : "#8A1C26" }}>
            {euros(share)}
          </span>
        )}
      </button>
      {i.url ? (
        <a
          className="flex h-11 w-11 shrink-0 items-center justify-center text-gris no-underline"
          href={i.url}
          target="_blank"
          rel="noopener noreferrer nofollow"
          aria-label={`Voir l'article « ${i.title} »`}
        >
          <IconExternal />
        </a>
      ) : (
        <span className="w-2 shrink-0" />
      )}
    </li>
  );
}

function Check({ on, size }: { on: boolean; size: number }) {
  return (
    <span
      aria-hidden="true"
      className="flex shrink-0 items-center justify-center rounded-full transition-all duration-200"
      style={{
        width: size,
        height: size,
        background: on ? "#2E7D52" : "transparent",
        border: on ? "none" : `${size > 20 ? 2.5 : 1.5}px solid #B9AC8E`,
        transform: on ? "scale(1)" : "scale(.96)",
      }}
    >
      {on && (
        <svg width={size * 0.6} height={size * 0.6} viewBox="0 0 24 24" fill="none" stroke="#FFF" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )}
    </span>
  );
}
