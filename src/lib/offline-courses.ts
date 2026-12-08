// Ce que « Mes courses » garde sur l'appareil pour s'ouvrir sans réseau.
export const COURSES_DATA_KEY = "hl-courses";
export const COURSES_PENDING_KEY = "hl-courses-pending";

/** À la déconnexion ou au changement de profil : rien de cette liste ne doit rester sur l'appareil. */
export function forgetOfflineCourses() {
  try {
    localStorage.removeItem(COURSES_DATA_KEY);
    localStorage.removeItem(COURSES_PENDING_KEY);
  } catch {}
  if (typeof caches !== "undefined") void caches.delete("hl-pages").catch(() => {});
}
