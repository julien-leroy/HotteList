"use client";

import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { CopyLink } from "./copy-link";
import { IconClose } from "./icons";

/** Téléphone : partage natif (WhatsApp, SMS…). Ordinateur : une fenêtre avec le lien et de quoi l'envoyer. */
export function ShareButton({ url, familyName }: { url: string; familyName: string }) {
  const [open, setOpen] = useState(false);
  const text = `Rejoins « ${familyName} » sur HotteList pour partager nos listes de Noël :`;
  const message = encodeURIComponent(`${text} ${url}`);

  async function share() {
    if (!navigator.share || !matchMedia("(pointer: coarse)").matches) return setOpen(true);
    try {
      await navigator.share({ title: "HotteList", text, url });
    } catch {
      /* partage annulé */
    }
  }

  return (
    <>
      <button type="button" className="btn b-light" onClick={share} style={{ minHeight: 40 }}>
        Partager l&apos;invitation
      </button>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="veil">
            <Dialog.Content className="modal flex flex-col gap-4 p-5 sm:p-7" style={{ maxWidth: 520 }} aria-describedby={undefined}>
              <div className="flex items-center justify-between gap-3">
                <Dialog.Title className="font-display m-0 text-[24px] font-bold">Partager l&apos;invitation</Dialog.Title>
                <Dialog.Close asChild>
                  <button className="btn b-soft b-icon" type="button" aria-label="Fermer" style={{ borderRadius: "50%" }}>
                    <IconClose size={18} />
                  </button>
                </Dialog.Close>
              </div>
              <CopyLink url={url} light={false} />
              <div className="flex flex-wrap gap-2.5">
                <a className="btn b-soft" href={`https://wa.me/?text=${message}`} target="_blank" rel="noreferrer">WhatsApp</a>
                <a className="btn b-soft" href={`mailto:?subject=${encodeURIComponent(`Rejoins ${familyName} sur HotteList`)}&body=${message}`}>E-mail</a>
              </div>
            </Dialog.Content>
          </Dialog.Overlay>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
