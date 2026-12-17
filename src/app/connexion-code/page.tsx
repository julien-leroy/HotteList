import { notFound, redirect } from "next/navigation";
import { getCurrentUser, safeNext } from "@/lib/auth";
import { mailEnabled } from "@/lib/mail";
import { SnowLayout } from "@/components/accueil/snow-layout";
import { CodeFlow } from "@/components/code-flow";

export const metadata = { title: "Connexion par code" };

export default async function ConnexionCode({ searchParams }: { searchParams: Promise<{ next?: string; email?: string }> }) {
  const { next, email } = await searchParams;
  const safe = safeNext(next) ?? undefined;
  if (await getCurrentUser()) redirect(safe ?? "/familles");
  if (!mailEnabled()) notFound();
  return (
    <SnowLayout>
      <div>
        <h1>Connexion par code</h1>
        <p className="lead">Pas besoin de mot de passe : on vous envoie un code à 6 chiffres par e-mail.</p>
      </div>
      <CodeFlow mode="LOGIN" next={safe} initialEmail={email ?? ""} />
    </SnowLayout>
  );
}
