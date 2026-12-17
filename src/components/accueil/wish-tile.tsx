import { Bike, BookOpen, Gift, Headphones, Shirt, Sprout, type LucideIcon } from "lucide-react";

/** Les envies montrées sur la page d'accueil : mêmes dessins et mêmes teintes que les illustrations des cadeaux. */
export const WISHES = {
  casque: { icon: Headphones, bg: "#DCE7F4", ink: "#2B5C93" },
  plante: { icon: Sprout, bg: "#DCEDE2", ink: "#1F4D36" },
  livre: { icon: BookOpen, bg: "#E7E0F3", ink: "#51407F" },
  velo: { icon: Bike, bg: "#D5EDE9", ink: "#1C5F57" },
  cadeau: { icon: Gift, bg: "#F6E7C1", ink: "#7A5410" },
  pull: { icon: Shirt, bg: "#F7DCE1", ink: "#8A1C3A" },
} satisfies Record<string, { icon: LucideIcon; bg: string; ink: string }>;
export type Wish = keyof typeof WISHES;

export function WishTile({ name, size }: { name: Wish; size: number }) {
  const { icon: Icon, bg, ink } = WISHES[name];
  return (
    <span className="ac-tile" style={{ width: size, height: size, borderRadius: size / 4, background: bg, color: ink }}>
      <Icon size={Math.round(size * 0.54)} strokeWidth={1.7} aria-hidden="true" />
    </span>
  );
}
