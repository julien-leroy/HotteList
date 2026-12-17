import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, safeNext } from "@/lib/auth";
import { SnowLayout } from "@/components/accueil/snow-layout";
import { LoginForm } from "@/components/auth-forms";
import { mailEnabled } from "@/lib/mail";
import { RecentFamilies } from "@/components/recent-families";

export const metadata = { title: "Se connecter" };

export default async function Connexion({ searchParams }: { searchParams: Promise<{ next?: string; email?: string }> }) {
  const { next, email } = await searchParams;
  const safe = safeNext(next) ?? undefined;
  if (await getCurrentUser()) redirect(safe ?? "/familles");
  const signupHref = `/inscription${safe || email ? `?${new URLSearchParams({ ...(safe ? { next: safe } : {}), ...(email ? { email } : {}) })}` : ""}`;

  return (
    <SnowLayout footer={<>Première visite&nbsp;? <Link href={signupHref}>Créer un compte</Link></>}>
      <h1>Vous revoilà</h1>
      <RecentFamilies />
      <LoginForm mail={mailEnabled()} next={safe} initialLogin={email ?? ""} />
    </SnowLayout>
  );
}
