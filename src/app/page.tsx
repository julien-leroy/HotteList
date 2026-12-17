import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Check, Link2 } from "lucide-react";
import { getCurrentUser, safeNext } from "@/lib/auth";
import { HotteMark, Logo } from "@/components/brand";
import { Garland, Treeline } from "@/components/festive";
import { BackToFamily } from "@/components/recent-families";
import { FamilyScene, Snowflakes } from "@/components/accueil/scene";
import { SecretDemo } from "@/components/accueil/secret-demo";
import { SantaDemo } from "@/components/accueil/santa-demo";
import { WishTile } from "@/components/accueil/wish-tile";

export const metadata: Metadata = {
  title: { absolute: "HotteList — toute la famille dans la même hotte" },
  description: "Chacun écrit ses envies, les autres réservent en secret. Les listes de Noël de toute la famille, au même endroit.",
};
export const viewport: Viewport = { themeColor: "#DFEBE6" };

const CREATE = "/inscription";

/** Page d'accueil publique : présente le site. La connexion est sur /connexion. */
export default async function Home({ searchParams }: { searchParams: Promise<{ next?: string; email?: string }> }) {
  const { next, email } = await searchParams;
  const safe = safeNext(next) ?? undefined;
  if (await getCurrentUser()) redirect(safe ?? "/familles");
  // Anciennes adresses de connexion (/?next=…, /?email=…), gardées dans des e-mails ou des favoris
  if (safe || email) redirect(`/connexion?${new URLSearchParams({ ...(safe ? { next: safe } : {}), ...(email ? { email } : {}) })}`);

  return (
    <main className="accueil">
      <section className="ac-hero">
        <Snowflakes />
        <header className="ac-nav">
          <Link href="/" className="logo" aria-label="HotteList, accueil"><Logo size={26} /></Link>
          <Link href="/connexion" className="btn ac-login">Se connecter</Link>
        </header>
        <div className="ac-intro">
          <h1>Toute la famille dans la même <span>hotte</span></h1>
          <p>Chacun écrit ses envies, les autres réservent en secret.</p>
          <Link href={CREATE} className="btn b-primary ac-cta">Créer ma famille</Link>
          <small>Gratuit. Vos proches entrent sans créer de compte.</small>
          <BackToFamily />
        </div>
        <FamilyScene />
      </section>

      <section className="ac-section ac-white">
        <SecretDemo />
      </section>

      <section className="ac-section ac-cream">
        <div className="ac-wrap">
          <h2>Prêt en deux minutes</h2>
          <ol className="ac-steps">
            <li>
              <div className="ac-pic" aria-hidden="true">
                <div className="ac-paste">
                  <span className="ac-url"><Link2 size={18} /> amazon.fr/casque-sans…</span>
                  <span className="ac-found">
                    <WishTile name="casque" size={58} />
                    <span><b>Casque sans fil</b><em>89 €</em></span>
                  </span>
                </div>
              </div>
              <h3>Collez un lien</h3>
              <p>La photo, le nom et le prix se remplissent tout seuls.</p>
            </li>
            <li>
              <div className="ac-pic" aria-hidden="true">
                <div className="ac-chat">
                  <span>Les listes sont ici&nbsp;!<br /><u>…/famille-dupont</u></span>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/avatars/51.webp" alt="" width={64} height={64} />
                </div>
              </div>
              <h3>Invitez la famille</h3>
              <p>Un seul lien à envoyer. Chacun touche son nom et entre.</p>
            </li>
            <li>
              <div className="ac-pic" aria-hidden="true">
                <div className="ac-taken">
                  <span className="ac-taken-tile"><WishTile name="plante" size={92} /><i><Check size={20} strokeWidth={3} /></i></span>
                  <span className="ac-pill ac-pill-green">Réservé par vous</span>
                </div>
              </div>
              <h3>Réservez un cadeau</h3>
              <p>Seul ou à plusieurs. Plus jamais deux fois le même.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="ac-cream ac-santa-zone">
        <SantaDemo />
      </section>

      <section className="ac-end">
        <div className="ac-garland"><Garland count={11} /></div>
        <h2>On s&apos;y met&nbsp;?</h2>
        <Link href={CREATE} className="btn b-primary ac-cta">Créer ma famille</Link>
        <p>Vous avez reçu un lien&nbsp;? Ouvrez-le, c&apos;est tout.</p>
        <div className="ac-hotte" aria-hidden="true">
          <i className="f1"><WishTile name="velo" size={92} /></i>
          <i className="f2"><WishTile name="livre" size={80} /></i>
          <i className="f3"><WishTile name="casque" size={68} /></i>
          <i className="f4"><WishTile name="cadeau" size={68} /></i>
          <i className="f5"><WishTile name="plante" size={84} /></i>
          <i className="f6"><WishTile name="pull" size={94} /></i>
          <HotteMark size={340} />
        </div>
        <Treeline />
      </section>
    </main>
  );
}
