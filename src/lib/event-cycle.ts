// Vie d'un événement : passé, puis archivé tout seul une semaine après. Module pur (testé).
import { daysUntil, parisDay } from "./utils";

/** Nombre de jours entre l'événement et son archivage automatique. */
export const ARCHIVE_DELAY_DAYS = 7;

export function isArchiveDue(eventDate: Date, now = new Date()) {
  return daysUntil(eventDate, now) <= -ARCHIVE_DELAY_DAYS;
}

/** Jour où les listes seront archivées (25 décembre → 1er janvier). */
export function archiveDate(eventDate: Date) {
  return new Date(Date.parse(`${parisDay(eventDate)}T12:00:00Z`) + ARCHIVE_DELAY_DAYS * 86_400_000);
}

/** « Noël », « Noël entre amis », « noel 2026 »… ou n'importe quel titre un 25 décembre. */
export function isChristmas(eventName: string, eventDate: Date) {
  const plain = eventName.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return /\bnoel\b/.test(plain) || parisDay(eventDate).endsWith("-12-25");
}

/** Noël revient tout seul : même jour, à la prochaine année qui n'est pas passée. */
export function nextChristmas(eventDate: Date, now = new Date()) {
  const [year, month, day] = parisDay(eventDate).split("-");
  const today = parisDay(now);
  let y = Number(year) + 1;
  while (`${y}-${month}-${day}` < today) y++;
  return new Date(`${y}-${month}-${day}T12:00:00Z`);
}

/** « Noël 2026 » (l'année n'est pas répétée si le titre la contient déjà). */
export function eventLabel(eventName: string, year: number) {
  return eventName.includes(String(year)) ? eventName : `${eventName} ${year}`;
}
