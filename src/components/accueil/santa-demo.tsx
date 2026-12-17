"use client";

import { useEffect, useRef, useState } from "react";

const PEOPLE = [["Léa", "05"], ["Papi", "53"], ["Claire", "39"], ["Mamie", "51"], ["Marc", "33"]] as const;

/** Un petit tirage au sort pour essayer : les visages défilent, puis s'arrêtent sur quelqu'un d'autre. */
export function SantaDemo() {
  const [at, setAt] = useState(0);
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function draw() {
    if (running) return;
    const target = (at + 1 + Math.floor(Math.random() * (PEOPLE.length - 1))) % PEOPLE.length;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setAt(target);
    setRunning(true);
    const turns = 2 * PEOPLE.length + ((target - at + PEOPLE.length) % PEOPLE.length);
    const step = (n: number) => {
      setAt((at + n) % PEOPLE.length);
      if (n === turns) return setRunning(false);
      timer.current = setTimeout(() => step(n + 1), 60 + 260 * (n / turns) ** 3);
    };
    step(1);
  }

  const [name, avatar] = PEOPLE[at];
  return (
    <div className="ac-santa">
      <div className="ac-santa-text">
        <h2>Et un Secret Santa, si ça vous tente</h2>
        <p>Le tirage se fait tout seul. Chacun découvre à qui il offre, et garde le secret.</p>
        <button type="button" className="btn ac-draw" onClick={draw} aria-disabled={running}>Tirer au sort</button>
      </div>
      <div className="ac-drawn">
        <span className="ac-face">
          {/* Toutes les images sont là dès le départ : le défilement ne clignote pas */}
          {PEOPLE.map(([n, a]) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={n} src={`/avatars/${a}.webp`} alt="" width={180} height={180} hidden={a !== avatar} />
          ))}
        </span>
        <span>Vous offrez à</span>
        <strong aria-hidden={running}>{name}</strong>
        <span className="sr-only" role="status">{running ? "" : `Vous offrez à ${name}`}</span>
      </div>
    </div>
  );
}
