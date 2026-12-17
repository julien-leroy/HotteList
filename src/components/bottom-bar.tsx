"use client";

import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconBookmark, IconGift, IconGroup } from "./icons";

// Barre d'onglets en bas de l'écran, sur téléphone seulement : tout est à portée de pouce.
// Sur ordinateur, ces liens restent dans l'en-tête.

export type Tab = "familles" | "profil" | "courses";

const FAMILIES_TAB_KEY = "hl-onglet-familles";

/**
 * L'onglet Familles se souvient de la page où on l'a laissé (une famille, ses années passées) :
 * on change d'onglet, on revient, on retrouve sa famille. Re-toucher l'onglet quand on y est déjà
 * ramène à la liste des familles.
 */
function useFamiliesHref(current?: Tab) {
  const path = usePathname();
  const [href, setHref] = useState("/familles");
  useEffect(() => {
    if (current === "familles") {
      try {
        localStorage.setItem(FAMILIES_TAB_KEY, path);
      } catch {}
      setHref("/familles");
      return;
    }
    try {
      const saved = localStorage.getItem(FAMILIES_TAB_KEY);
      if (saved && (saved === "/familles" || saved.startsWith("/f/"))) setHref(saved);
    } catch {}
  }, [current, path]);
  return href;
}

/** « Mes familles » de l'en-tête, sur ordinateur : même mémoire que l'onglet du bas. */
export function FamiliesNavLink({ current, className, style }: { current?: Tab; className: string; style: CSSProperties }) {
  const href = useFamiliesHref(current);
  return (
    <Link href={href} aria-current={current === "familles" ? "page" : undefined} className={className} style={style}>
      Mes familles
    </Link>
  );
}

export function BottomBar({ current, verified, userId, todo, bell }: { current?: Tab; verified: boolean; userId: string; todo: number; bell: ReactNode }) {
  const familiesHref = useFamiliesHref(current);
  // « Ma liste » : le profil pour un compte HotteList ; sinon sa liste dans la dernière famille ouverte
  const path = usePathname();
  const here = path.match(/^\/f\/[^/]+$/) ? path : null;
  const [lastFamily, setLastFamily] = useState<string | null>(null);
  useEffect(() => {
    if (verified) return;
    try {
      const last = JSON.parse(localStorage.getItem("hl-familles") ?? "[]")[0];
      if (last?.slug) setLastFamily(`/f/${last.slug}`);
    } catch {}
  }, [verified]);
  // Sur la page d'une famille, c'est celle-là (même à la toute première visite)
  const family = here ?? lastFamily;
  const listHref = verified ? "/profil" : family ? `${family}#p-${userId}` : "/familles";
  const onMyList = useOnMyList(!verified && here !== null, userId);

  return (
    <nav className="bottom-bar sm:hidden" aria-label="Navigation principale">
      <TabLink href={onMyList && here ? here : familiesHref} label="Familles" on={current === "familles" && !onMyList} icon={<IconGroup size={23} />} />
      <TabLink href={listHref} label="Ma liste" on={current === "profil" || onMyList} icon={<IconBookmark size={22} />} />
      <TabLink
        href="/courses"
        label="Ma hotte"
        on={current === "courses"}
        icon={
          <span className="relative">
            <IconGift size={24} strokeWidth={1.9} />
            {todo > 0 && <span className="tab-badge">{todo}</span>}
          </span>
        }
        aria={todo > 0 ? `Ma hotte, ${todo} cadeau${todo > 1 ? "x" : ""} à gérer` : undefined}
      />
      {bell}
    </nav>
  );
}

/** Invité sur la page d'une famille : sa liste est-elle à l'écran ? C'est elle qui allume l'onglet « Ma liste ». */
function useOnMyList(enabled: boolean, userId: string) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!enabled) return setOn(false);
    const check = () => {
      const r = document.getElementById(`p-${userId}`)?.getBoundingClientRect();
      const line = innerHeight / 3;
      // en fin de page, une liste courte ne peut pas monter jusqu'en haut : l'ancre suffit
      const asked = location.hash === `#p-${userId}`;
      setOn(Boolean(r && r.bottom > (asked ? 80 : line) && r.top < (asked ? innerHeight * 0.7 : line)));
    };
    check();
    addEventListener("scroll", check, { passive: true });
    return () => removeEventListener("scroll", check);
  }, [enabled, userId]);
  return on;
}

function TabLink({ href, label, on, icon, aria }: { href: string; label: string; on: boolean; icon: ReactNode; aria?: string }) {
  return (
    <Link href={href} className="tab" aria-current={on ? "page" : undefined} aria-label={aria}>
      {icon}
      <span>{label}</span>
    </Link>
  );
}
