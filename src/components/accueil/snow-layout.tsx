import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "../brand";
import { Snowflakes } from "./scene";

/** Connexion, inscription, codes et mots de passe : une seule carte, dans la neige de la page d'accueil. */
export function SnowLayout({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="snow">
      <Snowflakes count={26} />
      <header><Link href="/" className="logo" aria-label="HotteList, accueil"><Logo size={26} /></Link></header>
      <main>
        <div className="snow-heads" aria-hidden="true">
          {["53", "05", "39"].map((a) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={a} src={`/avatars/${a}.webp`} alt="" width={92} height={92} />
          ))}
        </div>
        <div className="snow-card">{children}</div>
        {footer && <p className="snow-foot">{footer}</p>}
      </main>
      <svg className="snow-ground" viewBox="0 0 1440 160" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 60C300 0 560 30 800 44C1060 60 1240 20 1440 56V160H0Z" />
      </svg>
    </div>
  );
}
