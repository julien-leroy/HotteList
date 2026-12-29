import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { personSelect, familyNicknames, withNickname, requireMember } from "@/lib/queries";
import { FestiveHeader, HeroTitle } from "@/components/festive";
import { Avatar } from "@/components/avatar";
import { formatPrice } from "@/lib/format";
import { eventLabel } from "@/lib/event-cycle";

export const metadata = { title: "Années passées" };

export default async function Archives({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ evenement?: string }> }) {
  const { slug } = await params;
  const { evenement } = await searchParams;
  const user = await requireUser(`/f/${slug}/archives`);
  const family = await db.family.findUnique({ where: { slug } });
  if (!family) notFound();
  await requireMember(user.id, family.id);

  const rawGifts = await db.gift.findMany({
    where: { familyId: family.id, archivedAt: { not: null }, deletedAt: null },
    include: { recipient: { select: personSelect }, participants: { include: { user: { select: personSelect } } } },
    orderBy: [{ archivedAt: "desc" }, { recipientId: "asc" }, { position: "asc" }],
  });
  const names = await familyNicknames(family.id);
  const gifts = rawGifts.map((g) => ({
    ...g,
    recipient: withNickname(g.recipient, names),
    participants: g.participants.map((p) => ({ ...p, user: withNickname(p.user, names) })),
  }));

  // Un événement à la fois (« Noël 2026 », « Anniversaire de Léa 2027 »…), le plus récent d'abord ;
  // puis par personne. Sur ses propres cadeaux, on ne montre pas qui les a offerts.
  const events = new Map<string, Map<string, { person: (typeof gifts)[number]["recipient"]; gifts: typeof gifts }>>();
  for (const g of gifts) {
    const label = eventLabel(g.archiveEvent ?? "Noël", g.archiveYear ?? g.archivedAt!.getFullYear());
    const byPerson = events.get(label) ?? new Map();
    const entry = byPerson.get(g.recipientId) ?? { person: g.recipient, gifts: [] };
    entry.gifts.push(g);
    byPerson.set(g.recipientId, entry);
    events.set(label, byPerson);
  }
  const labels = [...events.keys()];
  const selected = evenement && events.has(evenement) ? evenement : labels[0];

  return (
    <div className="min-h-screen bg-creme">
      <FestiveHeader user={user} current="familles" tone="bordeaux" compact>
        <div className="flex flex-col gap-2.5">
          <Link href={`/f/${family.slug}`} className="text-sm font-semibold no-underline" style={{ color: "var(--hero-soft)" }}>
            ← {family.name}
          </Link>
          <HeroTitle>Années passées</HeroTitle>
          <p className="m-0 text-base hero-soft">Ce qu&apos;on s&apos;est offert, événement par événement.</p>
        </div>
      </FestiveHeader>
      <main className="mx-auto flex max-w-[1200px] flex-col gap-10 px-6 pt-7 pb-24">
        {!selected && <p className="m-0 text-gris">Rien pour l&apos;instant. Les cadeaux offerts arrivent ici tout seuls, une semaine après chaque événement.</p>}
        {selected && (
          <section className="flex flex-col gap-5">
            {labels.length > 1 && (
              <nav className="flex flex-wrap gap-2" aria-label="Événements passés">
                {labels.map((l) => (
                  <Link
                    key={l}
                    href={`/f/${family.slug}/archives?evenement=${encodeURIComponent(l)}`}
                    aria-current={l === selected ? "page" : undefined}
                    className={`btn b-sm ${l === selected ? "b-primary" : "b-soft"}`}
                  >
                    {l}
                  </Link>
                ))}
              </nav>
            )}
            <h2 className="font-display m-0 text-[36px] leading-tight font-bold text-rouge sm:text-[44px]">{selected}</h2>
            <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fill,minmax(min(320px,100%),1fr))" }}>
              {[...events.get(selected)!.values()].map(({ person, gifts: list }) => (
                <div key={person.id} className="panel flex flex-col gap-3 p-5">
                  <div className="flex items-center gap-3">
                    <Avatar person={person} size={40} />
                    <h3 className="font-display m-0 text-[22px] font-bold">{person.id === user.id ? "Pour moi" : `Pour ${person.firstName}`}</h3>
                  </div>
                  <ul className="m-0 flex list-none flex-col gap-2 p-0">
                    {list.map((g) => (
                      <li key={g.id} className="flex flex-col gap-0.5 rounded-xl bg-ivoire px-3 py-2" style={{ border: "1px solid #E3D6BA" }}>
                        <span className="flex items-center justify-between gap-2">
                          <span className="font-semibold">{g.title}</span>
                          {g.price && <span className="tag">{formatPrice(g.price)}</span>}
                        </span>
                        {g.recipientId !== user.id && g.participants.length > 0 && (
                          <span className="text-[13px] text-gris">Offert par {g.participants.map((p) => p.user.firstName).join(", ")}</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
