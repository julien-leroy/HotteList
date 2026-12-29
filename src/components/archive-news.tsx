"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { markArchiveSeen } from "@/app/actions/family";
import type { ArchiveNews as News } from "@/lib/event-archive";
import { eventDay } from "@/lib/format";
import { IconGift } from "./icons";

/** « Noël 2026 est rangé ! » : une seule fois par personne, à sa première visite après l'archivage. */
export function ArchiveNews({ news }: { news: News[] }) {
  const router = useRouter();
  const [seen, setSeen] = useState<string[]>([]);
  const n = news.find((x) => !seen.includes(x.archiveId));
  if (!n) return null;

  const { familyId, archiveId } = n;
  async function close(href?: string) {
    setSeen((s) => [...s, archiveId]);
    // retenu avant de changer de page, sinon la popup reviendrait sur la suivante
    await markArchiveSeen(familyId, archiveId).catch(() => {});
    if (href) router.push(href);
  }
  const mine = [n.received && `${n.received} pour vous`, n.given && `${n.given} de votre part`].filter(Boolean).join(", ");

  return (
    <Dialog.Root open onOpenChange={(o) => !o && close()}>
      <Dialog.Portal>
        <Dialog.Overlay className="santa-veil">
          <Dialog.Content className="santa-reveal" aria-describedby={undefined} key={n.archiveId}>
            <p className="santa-reveal-kicker">{n.familyName}</p>
            <IconGift size={64} stroke="#FFCB2E" strokeWidth={1.8} />
            <Dialog.Title className="font-display m-0 text-[34px] leading-tight font-bold text-ivoire">{n.label}, c&apos;est rangé&nbsp;!</Dialog.Title>
            <p className="m-0 text-[16px] leading-relaxed text-[#F6DCDD]">
              {n.total > 0 && (
                <>
                  {n.total > 1 ? `${n.total} cadeaux sont` : "1 cadeau est"} dans «&nbsp;Années passées&nbsp;»{mine && `, dont ${mine}`}.
                  <br />
                </>
              )}
              Les autres souhaits restent sur les listes.
            </p>
            <p className="m-0 text-[16px] font-semibold text-or-clair">
              {n.next ? `Prochain rendez-vous : ${n.next.name}, ${eventDay(n.next.date)}` : "Prochain événement : à choisir dans la famille"}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5">
              {n.total > 0 && (
                <button type="button" className="btn b-light" onClick={() => close(`/f/${n.slug}/archives`)}>
                  Voir les cadeaux
                </button>
              )}
              <button type="button" className="btn b-santa" onClick={() => close()} autoFocus>
                Continuer
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Overlay>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
