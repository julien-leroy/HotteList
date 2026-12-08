"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { IconBookmark, IconGift, IconGroup } from "./icons";

// Barre d'onglets en bas de l'écran, sur téléphone seulement : tout est à portée de pouce.
// Sur ordinateur, ces liens restent dans l'en-tête.

export type Tab = "familles" | "profil" | "courses";

export function BottomBar({ current, verified, userId, todo, bell }: { current?: Tab; verified: boolean; userId: string; todo: number; bell: ReactNode }) {
  // « Ma liste » : le profil pour un compte HotteList ; sinon sa liste dans la dernière famille ouverte
  const [listHref, setListHref] = useState(verified ? "/profil" : "/familles");
  useEffect(() => {
    if (verified) return;
    try {
      const last = JSON.parse(localStorage.getItem("hl-familles") ?? "[]")[0];
      if (last?.slug) setListHref(`/f/${last.slug}#p-${userId}`);
    } catch {}
  }, [verified, userId]);

  return (
    <nav className="bottom-bar sm:hidden" aria-label="Navigation principale">
      <TabLink href="/familles" label="Familles" on={current === "familles"} icon={<IconGroup size={23} />} />
      <TabLink href={listHref} label="Ma liste" on={current === "profil"} icon={<IconBookmark size={22} />} />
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

function TabLink({ href, label, on, icon, aria }: { href: string; label: string; on: boolean; icon: ReactNode; aria?: string }) {
  return (
    <Link href={href} className="tab" aria-current={on ? "page" : undefined} aria-label={aria}>
      {icon}
      <span>{label}</span>
    </Link>
  );
}
