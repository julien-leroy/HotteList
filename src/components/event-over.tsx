"use client";

import { useState, type ReactNode } from "react";
import { setEvent } from "@/app/actions/family";
import { IconStar } from "./icons";
import { useAction } from "./toaster";

function Banner({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mx-auto max-w-[1200px] px-6 pt-6">
      <div
        className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-[22px] px-5 py-5 text-ivoire sm:px-7"
        style={{ background: "linear-gradient(135deg,#1F4D36,#14382A)", border: "2px solid #D9A93E", boxShadow: "0 24px 50px -30px rgba(20,56,42,.9)" }}
      >
        <div className="flex min-w-0 flex-[1_1_300px] items-center gap-4">
          <span className="flex h-12 w-12 flex-none items-center justify-center rounded-full bg-or-clair text-bordeaux-fonce">
            <IconStar size={22} />
          </span>
          <div className="flex min-w-0 flex-col gap-1">
            <h2 className="font-display m-0 text-[24px] leading-tight font-bold">{title}</h2>
            <p className="m-0 text-[15px] text-[#D8E8DE]">{children}</p>
          </div>
        </div>
        {action}
      </div>
    </div>
  );
}

/** L'événement est passé : les listes seront archivées toutes seules, personne n'a rien à faire. */
export function EventOver({ eventName, archivedOn }: { eventName: string; archivedOn: string }) {
  return (
    <Banner title={`C'est fini pour ${eventName} ! Merci à tous`}>
      Les cadeaux offerts iront tout seuls dans «&nbsp;Années passées&nbsp;» le {archivedOn}.
    </Banner>
  );
}

/** Archivé, et ce n'était pas Noël : on propose de choisir la suite (Noël déjà rempli). */
export function NextEvent({ familyId, isAdmin, christmas, today }: { familyId: string; isAdmin: boolean; christmas: string; today: string }) {
  const { pending, run } = useAction();
  const [name, setName] = useState("Noël");
  const [date, setDate] = useState(christmas);
  if (!isAdmin) return <Banner title="Et maintenant ?">Un admin va choisir le prochain événement de la famille.</Banner>;
  return (
    <Banner
      title="Quel est le prochain événement ?"
      action={
        <form
          className="flex flex-[1_1_420px] flex-wrap items-center gap-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => setEvent(familyId, name, date), "C'est noté !");
          }}
        >
          <input className="input flex-[2_1_170px]" aria-label="Événement" value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={60} />
          <input className="input flex-[1_1_150px]" aria-label="Date" type="date" min={today} value={date} onChange={(e) => setDate(e.target.value)} required />
          <button className="btn b-santa" style={{ minWidth: 0 }} disabled={pending}>
            Valider
          </button>
        </form>
      }
    >
      Les listes sont prêtes pour la suite.
    </Banner>
  );
}
