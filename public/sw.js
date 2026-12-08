// Service worker de HotteList.
// - Rend le site installable (« Installer l'application »).
// - Garde « Mes courses » pour l'ouvrir tout de suite, même sans réseau : la page est servie depuis
//   l'appareil puis remise à jour en arrière-plan ; la liste elle-même se rafraîchit par /api/courses.
// - Tout le reste du site passe directement par le réseau, comme avant (toujours à jour).

const PAGES = "hl-pages";
const STATIC = "hl-static-v1";
const OFFLINE_PAGE = "/courses";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys()) if (![PAGES, STATIC].includes(k)) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);

// La page Mes courses envoie la liste des fichiers qu'elle a chargés : on les garde pour le hors-ligne.
self.addEventListener("message", (e) => {
  const d = e.data;
  if (!d || d.type !== "keep") return;
  e.waitUntil(
    (async () => {
      const cache = await caches.open(STATIC);
      for (const url of (d.urls || []).slice(0, 150)) {
        if (!(await cache.match(url))) await cache.add(url).catch(() => {});
      }
      await refreshPage();
    })(),
  );
});

async function refreshPage() {
  const res = await fetch(OFFLINE_PAGE, { credentials: "same-origin" });
  // Pas connecté : /courses redirige vers l'accueil ; on ne garde surtout pas cette réponse
  if (res.ok && !res.redirected && res.type === "basic") await (await caches.open(PAGES)).put(OFFLINE_PAGE, res.clone());
  else if (res.redirected) await caches.delete(PAGES);
  return res;
}

const isStatic = (p) => p.startsWith("/_next/static/") || p.startsWith("/avatars/") || p.startsWith("/icons/") || p.startsWith("/brand/");

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Fichiers versionnés (nom unique à chaque mise à jour) : l'appareil d'abord
  if (isStatic(url.pathname)) {
    e.respondWith(
      caches.match(req).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok && url.pathname.startsWith("/_next/static/")) {
              const copy = res.clone();
              caches.open(STATIC).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
    return;
  }

  if (req.mode !== "navigate") return;

  // Mes courses : affichée tout de suite depuis l'appareil, mise à jour en arrière-plan
  if (url.pathname === OFFLINE_PAGE) {
    e.respondWith(
      (async () => {
        const cached = await caches.match(OFFLINE_PAGE, { cacheName: PAGES, ignoreVary: true });
        const network = refreshPage();
        if (cached) {
          e.waitUntil(network.catch(() => {}));
          return cached;
        }
        return network;
      })(),
    );
    return;
  }

  // Autre page sans réseau (ex. l'appli rouverte dans le métro) : on bascule sur Mes courses si on l'a
  e.respondWith(
    fetch(req).catch(async () => {
      const cached = await caches.match(OFFLINE_PAGE, { cacheName: PAGES, ignoreVary: true });
      if (!cached) return Response.error();
      return new Response('<!doctype html><meta charset="utf-8"><script>location.replace("/courses")</script>', {
        headers: { "Content-Type": "text/html; charset=utf-8" },
      });
    }),
  );
});
