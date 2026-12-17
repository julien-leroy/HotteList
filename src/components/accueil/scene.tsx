import type { CSSProperties } from "react";
import { WISHES, type Wish } from "./wish-tile";

/** Flocons, placés toujours pareil (pas de hasard : même rendu serveur et navigateur). */
export function Snowflakes({ count = 34 }: { count?: number }) {
  return (
    <div className="ac-snow" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const size = [4, 5, 7, 9][(i * 7) % 4];
        return (
          <i
            key={i}
            style={{ left: `${(i * 61.8 + 4) % 100}%`, top: `${(i * 37.3 + 3) % 78}%`, width: size, height: size, opacity: [0.55, 0.8, 1][i % 3], animationDelay: `${-((i * 1.7) % 9)}s` }}
          />
        );
      })}
    </div>
  );
}

// Le personnage (public/avatars), sa taille, sa hauteur dans la neige et, pour certains, son envie
const CAST: { avatar: string; scale?: number; y?: number; wish?: Wish }[] = [
  { avatar: "57", scale: 0.82 },
  { avatar: "46", y: -4, wish: "pull" },
  { avatar: "53", y: -12 },
  { avatar: "51", y: 2, wish: "livre" },
  { avatar: "05", scale: 0.86, y: 6 },
  { avatar: "33", y: -14, wish: "casque" },
  { avatar: "39", y: -6 },
  { avatar: "10", scale: 0.84, y: 8, wish: "velo" },
  { avatar: "12", y: -8, wish: "plante" },
  { avatar: "64", scale: 0.78, y: 4 },
];

/** Toute la famille dans la neige, chacun avec son envie dans une bulle. */
export function FamilyScene() {
  return (
    <div className="ac-scene" aria-hidden="true">
      <svg className="ac-ridge" viewBox="0 0 1200 80" preserveAspectRatio="xMidYMax slice">
        <path d="M0 80 L0 60 L30 30 L60 60 L80 40 L110 12 L140 46 L160 30 L190 58 L210 44 L240 20 L270 52 L300 60 L320 36 L350 8 L380 44 L400 34 L430 60 L460 40 L480 26 L510 54 L540 60 L560 30 L590 4 L620 40 L640 30 L670 58 L700 46 L720 22 L750 54 L780 60 L800 34 L830 10 L860 46 L880 36 L910 60 L940 42 L960 24 L990 52 L1020 60 L1040 32 L1070 6 L1100 42 L1120 32 L1150 58 L1180 40 L1200 26 L1200 80 Z" />
      </svg>
      <svg className="ac-hill" viewBox="0 0 1440 200" preserveAspectRatio="none">
        <path d="M0 92C260 20 520 10 760 34C1010 60 1220 30 1440 74V200H0Z" />
      </svg>
      <div className="ac-cast">
        {CAST.map(({ avatar, scale = 1, y = 0, wish }, i) => {
          const w = wish && WISHES[wish];
          return (
            <span key={avatar} className="ac-who" style={{ "--s": scale, "--y": `${y}px`, "--d": `${0.08 * Math.abs(i - 5)}s` } as CSSProperties}>
              {w && <span className="ac-bubble" style={{ color: w.ink, animationDelay: `${-i * 0.7}s` }}><w.icon strokeWidth={1.6} /></span>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/avatars/${avatar}.webp`} alt="" width={150} height={150} />
            </span>
          );
        })}
      </div>
      <svg className="ac-front" viewBox="0 0 1440 120" preserveAspectRatio="none">
        <path d="M0 40C240 4 480 22 720 30C980 40 1200 4 1440 34V120H0Z" />
      </svg>
    </div>
  );
}
