"use client";

import { useState } from "react";
import { WishTile, type Wish } from "./wish-tile";

const GIFTS: { wish: Wish; name: string; price: string; tag: string; tone: string }[] = [
  { wish: "casque", name: "Casque sans fil", price: "89 €", tag: "À trois", tone: "ac-pill-gold" },
  { wish: "plante", name: "Une belle plante", price: "35 €", tag: "Réservé par Marc", tone: "ac-pill-red" },
  { wish: "pull", name: "Pull en laine", price: "49 €", tag: "Encore libre", tone: "ac-pill-green" },
];

/** La même liste vue par Sophie (rien) et par les autres (qui offre quoi). */
export function SecretDemo() {
  const [others, setOthers] = useState(true);
  const choice = (forOthers: boolean, avatar: string, label: string) => (
    <button type="button" aria-pressed={others === forOthers} onClick={() => setOthers(forOthers)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/avatars/${avatar}.webp`} alt="" width={48} height={48} />
      {label}
    </button>
  );
  return (
    <div className="ac-wrap ac-secret">
      <div className="ac-secret-text">
        <h2>Sophie ne se doute de rien</h2>
        <p>Même liste, deux regards. Essayez.</p>
        <div className="ac-choices" role="group" aria-label="Qui regarde la liste ?">
          {choice(false, "12", "Sophie regarde")}
          {choice(true, "33", "Les autres regardent")}
        </div>
      </div>
      <div className="ac-list">
        <div className="ac-list-head">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/avatars/12.webp" alt="" width={60} height={60} />
          <div><strong>Sophie</strong><span>3 souhaits</span></div>
        </div>
        <ul aria-live="polite">
          {GIFTS.map((g) => (
            <li key={g.wish}>
              <WishTile name={g.wish} size={52} />
              <span className="ac-gift"><b>{g.name}</b><em>{g.price}</em></span>
              {others && <span className={`ac-pill ac-pop ${g.tone}`}>{g.tag}</span>}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
