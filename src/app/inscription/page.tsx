import { redirect } from "next/navigation";
import { getCurrentUser, safeNext } from "@/lib/auth";
import { SnowLayout } from "@/components/accueil/snow-layout";
import { SignupForm } from "@/components/auth-forms";
import { mailEnabled } from "@/lib/mail";

export const metadata = { title: "Créer un compte" };

export default async function Inscription({ searchParams }: { searchParams: Promise<{ next?: string; email?: string }> }) {
  const { next, email } = await searchParams;
  const safe = safeNext(next) ?? undefined;
  if (await getCurrentUser()) redirect(safe ?? "/familles");
  return (
    <SnowLayout>
      <div>
        <h1>Bienvenue</h1>
        <p className="lead">D&apos;abord vous, ensuite votre famille.</p>
      </div>
      <SignupForm next={safe} mail={mailEnabled()} initialEmail={email ?? ""} />
    </SnowLayout>
  );
}
