# HotteList — architecture technique (version simplifiée)

_Document de référence. Dernière mise à jour : 29 décembre 2026 (archivage automatique des événements, voir § 6) ; 17 décembre 2026 (page d'accueil publique, voir § 19 ; page famille allégée, voir § 18) ; 8 décembre 2026 (Ma hotte : liste à cocher hors ligne, barre d’onglets sur téléphone, ouverture sur la dernière famille) ; 23 novembre 2026 (lecture des liens site par site, illustrations par catégorie, nouveau formulaire d'ajout ; avatars illustrés, mode discret des idées ; 21 novembre : entrée dans une famille sans compte ni mot de passe, comptes non vérifiés gardés un an sur l'appareil ; avant : barre de la famille allégée, plus de défilement horizontal sur téléphone ; cartes avec description, ajout sur téléphone, Secret Santa lancé depuis l'encart ; titres en Damion, favicon, montagnes en entier, ordre des listes, bouton de téléchargement ; avant : export PDF / Excel, Secret Santa)._
_Développement lancé le 9 novembre 2026. Ajout de souhait et d'idée en popup depuis la v1.1. Code : https://github.com/julien-leroy/HotteList_

## 1. Décisions prises

| Sujet | Décision |
|---|---|
| Nom | **HotteList** |
| Public | Amis et familles de Julien (petit volume) |
| Inscription | **Ouverte** : n'importe qui peut créer un compte (e-mail confirmé) puis créer ses propres familles. **Par le lien d'une famille, ni compte ni mot de passe** : on touche son nom ou on donne son prénom (compte non vérifié, retrouvé automatiquement sur l'appareil) |
| Hébergement | Serveur Debian perso à la maison : x86, 8 Go de RAM, IP fixe. Passage sur VPS possible plus tard |
| Node.js | **24**, installé avec nvm (`.nvmrc` dans le dépôt) |
| Adresse | `hottelist.julienfluenceur.online` (DNS hors Cloudflare : un simple enregistrement A suffit) |
| Reverse proxy | **Caddy**, déjà en place sur le serveur pour les autres projets |
| Port de l'application | **9000** |
| Simplicité | **Pas de Docker**, **SQLite** |
| E-mails | **Facultatifs**, par le SMTP d'Amen (`noreply@julienfluenceur.online`) : connexion par code, mot de passe oublié, confirmation d'adresse, mention dans un commentaire, rappel J-7, tirage du Secret Santa. Jamais envoyés depuis le serveur maison |
| Mentions | Dans un commentaire, `@Prénom` prévient la personne (notification + e-mail avec le cadeau et le commentaire mis en avant). Le destinataire du cadeau n'est **jamais** mentionnable |
| Images | **Aucune image stockée sur le serveur** : on enregistre l'adresse de l'image trouvée dans le lien (affichée directement depuis le site d'origine), ou une **illustration** du site (`illu:<clé>`, 26 catégories : jeu vidéo, plante, voiture…) |
| Listes | Une liste par famille. Sur le profil, ma liste pour chaque famille ; glisser-déposer pour **déplacer** ou **copier** un souhait vers une autre famille, et pour changer l'ordre |
| Cadeau à plusieurs | On indique seulement qu'on participe (pas de montant). Les détails se règlent en commentaire |
| Comptes gérés | Un adulte crée et administre des comptes « en procuration » (ex. ses enfants) et voit tout sur leurs listes |
| Événement | Chaque famille a un **événement** : titre et date. Par défaut **Noël, le 25 décembre** ; à la création, « Changer » propose Noël, Anniversaire (« Anniversaire de … » pré-rempli) ou Autre, avec une date au choix (pas dans le passé). Modifiable ensuite par l'admin |
| Fin de l'événement | **Tout est automatique** (29 décembre 2026) : 7 jours après sa date, l'événement est archivé dans « Années passées », Noël est reconduit à l'année suivante, et chacun en est prévenu une fois par une popup (§ 6) |
| DA | Validée le 12 novembre 2026 (détail : document « da-hottelist » du projet). En-têtes pointillés avec guirlande et montagnes, sur deux fonds : **vert sapin** par défaut (accueil, connexion, mes familles, profil, courses) et **bordeaux** en second pour l'univers d'une famille (page famille, années passées, invitation), via `tone` de `FestiveHeader` et `AuthLayout`. Sac `#CF2B35`, or `#FFCB2E`, encre `#1F3A2C`, crème `#F7F1E3`. **Damion** (manuscrite, licence libre OFL, depuis le 14 novembre à la place de Santa Natale dont la version gratuite remplaçait chiffres et ponctuation par un tampon) pour « Hotte » et les titres courts qui tiennent sur une ligne (`HeroTitle` et `listTitleProps` de `src/lib/script-metrics.ts` décident ; sinon Merienda), **Merienda** gras (manuscrite lisible) pour les autres titres, **Fraunces** italique seulement pour le « List » du logo, **Inter** pour le reste |
| Ma hotte | Page `/courses` (appelée « Mes courses » jusqu'au 8 décembre 2026, refaite ce jour-là) : **liste à cocher** de tout ce que j'offre. Toute la ligne coche (« géré », privé) ; les cadeaux d'une même personne restent ensemble, ce qui est géré descend dans « Géré (n) » replié. En haut, « X sur Y gérés », barre de progression et reste ≈ ma part (cadeau à plusieurs divisé). En dessous, le **rappel par personne**. **Hors ligne** : liste gardée sur l'appareil (localStorage `hl-courses`), coches faites sans réseau en attente (`hl-courses-pending`) puis envoyées au retour du réseau par `/api/courses` (GET / POST, pas d'action serveur : reste valable après une mise à jour). En base, `GiftParticipant.status` garde ses valeurs : décoché = `A_ACHETER`, coché = `ACHETE` (`EMBALLE`, ancien, compte comme géré) |
| Secret Santa | **Option de famille** (`Family.santaMode`) : case « Activer le Secret Santa » à la création, ou dans les Réglages (admin). L'activer ne tire rien : elle fait apparaître l'encart à droite de la page famille (absent sinon), d'où un admin **lance le tirage** entre tous les membres qui ont leur compte (3 minimum). Chacun reçoit une notification et un **e-mail** (sans le nom, si adresse confirmée et rappels activés), puis clique sur **« Découvrir »** : animation où les prénoms défilent puis s'arrêtent sur la personne tirée (`revealedAt`). Encart sur le côté de la page famille (en haut sur téléphone) : « Vous offrez un cadeau à … », budget, « Revoir le tirage ». La liste de la personne tirée passe **en premier**, sur fond doré. Réglages admin : budget, **Relancer le tirage** (tout le monde redécouvre), compteur « X sur Y l'ont découvert ». Chacun ne voit que son tirage, admin compris ; le nom ne quitte le serveur qu'au clic sur « Découvrir ». Couper le mode annule le tirage |
| Avatars | **64 personnages de Noël** (`public/avatars/01.webp` … `64.webp`, fond transparent, 244 px) posés sur un **fond de cercle** : 8 couleurs du site, 6 couleurs fantaisie, 7 dégradés (`src/lib/avatars.ts`). Choisis dans **Mon profil → Mon compte → Mon avatar** (popup `src/components/avatar-picker.tsx`), et pour un compte géré dans sa fiche. Sans avatar : initiales sur la couleur du compte, comme avant. Affichés partout via `Avatar` ; dans les **commentaires**, le personnage seul, sans fond (`bare`) |
| Logo et favicon | La hotte : sac de toile rouge, cadeau doré avec ombre floue, lien vert noué d'or. Dessin source : `src/components/brand.tsx` (`HotteMark`, `Wordmark`, `Logo`). Sur crème et sapin, la hotte classique ; sur bordeaux, couleurs inversées (`HotteMark inverse` : sac sapin `#2A6B4B`, lien rouge vif `#FF4A55`). Favicon `src/app/icon.svg` + `src/app/favicon.ico` (16/32/48) : le cadeau du logo au trait doré épais, penché, sur carré bordeaux ; **icônes d'application** (depuis le 14 décembre 2026) : la hotte rouge sur fond crème (`public/icons/hotte-192.png`, `hotte-512.png`, `hotte-maskable-512.png` avec plus de marge pour les icônes rondes d'Android, `src/app/apple-icon.png` pour l'iPhone), tirées du dessin de `HotteMark` ; logos de `public/brand/` (texte en tracés), image de partage `src/app/opengraph-image.png`, logo des e-mails `public/brand/hottelist-logo-blanc.png` |

## 2. Vue d'ensemble

Une seule application **Next.js (TypeScript)** lancée par Node.js sur le port 9000. La base tient dans **un seul fichier SQLite**.

```
Internet ─► Caddy (HTTPS, hottelist.julienfluenceur.online) ─► Node.js : HotteList (127.0.0.1:9000)
                                                                 └─► data/hottelist.db (SQLite)
Navigateur ─► images affichées directement depuis le site marchand (amazon.fr, fnac.com…)
```

Tout le site tient dans un dossier, `/opt/hottelist`. Pour sauvegarder, il suffit de copier `data/`.

## 3. Bibliothèques

| Besoin | Choix | Remarque |
|---|---|---|
| Framework | Next.js 16 (App Router) + React 19 + TypeScript | Pages et logique serveur (actions serveur) au même endroit |
| Base de données | **SQLite** (mode WAL) | Un fichier, rien à installer |
| Accès BDD | Prisma 6 | Fonctionne avec SQLite ; on pourra basculer sur PostgreSQL plus tard |
| Authentification | **Maison, minimale** : mots de passe hachés avec scrypt (intégré à Node), sessions en base, cookie httpOnly | Better Auth écarté : il impose une adresse e-mail par utilisateur, incompatible avec les comptes gérés sans identifiant |
| Validation | Zod | |
| E-mails | Nodemailer (SMTP Amen) | Activés seulement si `SMTP_*` est renseigné dans `.env` |
| Styles | Tailwind CSS 4 | `src/styles/` : `tokens.css` (couleurs et polices, seule source), `base.css`, `festive.css` (logo, en-tête, guirlande, pages d'accueil), `components.css` (boutons, champs, cartes, popups) ; `src/app/globals.css` ne fait que les importer |
| Popup, menus | Radix UI (Dialog, DropdownMenu) | Accessible au clavier |
| Glisser-déposer | dnd-kit | Souris, tactile (appui long), clavier |
| Polices | @fontsource-variable (Fraunces, Inter, Merienda), @fontsource/damion | Auto-hébergées : aucune requête vers Google. Toutes sous licence libre (OFL) |
| Export | pdfkit (PDF) et exceljs (Excel) | Hors bundle (`serverExternalPackages`) |
| Lecture des liens | cheerio + requête HTTP maison, un adaptateur par site | `src/lib/link-preview/` : JSON-LD, Open Graph, microdonnées, plus un adaptateur pour Amazon, AliExpress, Fnac, Apple, Vinted, Decathlon, Cdiscount, Leboncoin |
| Illustrations | lucide-react (licence ISC) | Dessins des catégories de cadeaux |
| Lancement | **systemd** (service Debian, Node via nvm) | Redémarre tout seul |
| Tests | Vitest | Règles de visibilité, blocage réseau local, lecture des pages produit (pages de référence par site), illustrations |

Supprimés : Docker, PostgreSQL, sharp et stockage d'images, Better Auth.

## 4. Images des cadeaux et lecture des liens

- Quand on colle un lien, le serveur lit **uniquement la page HTML** et renvoie le titre, l'**adresse** de l'image, le prix et la devise. Rien n'est téléchargé ni gardé à part cette adresse.
- **Chaîne de lecture** (`src/lib/link-preview/`) : `index.ts` (mémoire, journal) → `fetcher.ts` (requête sécurisée) → `parse.ts` (fusion champ par champ : adaptateur du site, puis JSON-LD, Open Graph, microdonnées, `<title>`, et enfin l'adresse elle-même).
- **Un adaptateur par site** (`sites/<site>.ts`, 30 à 90 lignes) : domaine reconnu, adresse nettoyée (Amazon → `/dp/ASIN`, paramètres de suivi retirés), en-têtes (AliExpress en euros), sélecteurs propres au site, nettoyage du titre (« … | Vinted »), image à taille raisonnable (Amazon 1000 px, Apple 1200 px), page anti-robot reconnue, titre deviné depuis l'adresse. Sites reconnus : **Amazon, AliExpress, Fnac, Apple, Vinted, Decathlon, Cdiscount, Leboncoin** ; les autres passent par les extracteurs génériques. **Ajouter un site** : copier `sites/fnac.ts`, l'inscrire dans `sites/index.ts`, enregistrer une page de référence.
- **Sites qui bloquent les robots** (Datadome, Cloudflare… : Fnac, Decathlon et Leboncoin le plus souvent, parfois Amazon) : la page anti-robot est reconnue et ignorée (plus de titre ni d'image de captcha) ; on garde le nom deviné depuis l'adresse quand elle le contient, et le formulaire le dit. AliExpress charge son prix après coup : titre et photo seulement.
- Réponse : `status` = `complete` (titre, photo, prix), `partial`, `blocked` ou `empty`, plus `siteName`. Résultats gardés en mémoire 24 h (échecs : 1 h), 500 liens au plus. Une ligne `[apercu-lien]` par lecture dans le journal : site, code HTTP, source de chaque champ, durée.
- **Pages de référence** : `tests/fixtures/sites/<nom>.html` + `<nom>.json` (adresse et résultat attendu), vérifiées par `tests/link-preview-sites.test.ts`. Outil : `npm run lien -- <adresse>` montre ce qui est trouvé et d'où ; `--save <nom>` enregistre la page (allégée) comme référence ; `npm run lien -- --check` relit toutes les adresses de référence et signale les sites qui ne donnent plus titre, photo ou prix (cron hebdomadaire possible).
- **Illustrations** (`src/lib/gift-illustrations.ts`, dessins dans `src/components/gift-illustration.tsx`) : 26 catégories, enregistrées comme `illu:<clé>` dans `Gift.imageUrl` (validé côté serveur). Sans photo, le formulaire en propose une d'après le titre (« Manette PS5 » → jeu vidéo, « Casque vélo » → vélo).
- La carte affiche la photo directement depuis le site d'origine (`<img referrerpolicy="no-referrer" loading="lazy">`) ; si elle ne charge plus, le cadeau dessiné par défaut. Les e-mails n'affichent que les vraies photos.
- Sécurité de la lecture des liens : délai de 7 s, 2 Mo maximum, 5 redirections, ports 80/443 seulement, et **blocage des adresses du réseau local vérifié au moment même de la connexion** (y compris après redirection ou résolution DNS piégée). Limite de 30 lectures par 10 min et par utilisateur.

## 4 bis. Ajouter un souhait

- **Le lien d'abord** : bouton « Coller », lecture dès le collage (ou après une courte pause en tapant), texte autour de l'adresse ignoré. Titre et prix se remplissent sans écraser ce qu'on a tapé ; dans le champ du lien, une roue pendant la lecture, puis une coche verte (infos récupérées) ou une croix rouge (site qui bloque ou rien trouvé), détail au survol. Aucun texte d'aide sous le champ.
- **Image** : une vignette avec « Changer », qui ouvre la grille : photo du lien, illustrations (celle devinée d'après le titre en premier, marquée « suggérée »), « Autre image » (adresse à coller).
- Précisions repliées (« + Ajouter une précision »). **Coup de cœur** : bouton étoile dans l'en-tête de la popup, à côté de la croix (à côté du titre en modification et sur la page « Partager ») ; sur la carte, pastille dorée « ★ Coup de cœur ». Aperçu de la carte à droite sur ordinateur ; sur téléphone, la vignette en tient lieu et les boutons restent en bas.

- **Partager depuis une autre appli** (Android, HotteList installée) : bouton Partager d'Amazon, Fnac, Vinted, du navigateur… → HotteList. Le manifeste (`share_target`, `src/app/manifest.ts`) ouvre `/partager` : formulaire d'ajout déjà rempli (adresse trouvée même au milieu du texte, titre partagé nettoyé comme une page : `src/lib/share.ts`), famille de la dernière visite déjà choisie (pastilles pour changer), et la liste d'un compte géré au choix. Après l'ajout : retour sur la page de la famille. Le partage transmet le vrai titre, pas la photo : pour un site qui bloque (Fnac, Decathlon), titre exact + illustration. Pas disponible sur iPhone (Safari ne le permet pas aux sites).

## 5. Comptes

- **Inscription ouverte, validée par code** : prénom, nom facultatif, adresse e-mail et mot de passe de 8 caractères minimum. Un code à 6 chiffres (10 min, 5 essais) est envoyé à l'adresse ; le compte n'existe vraiment (identifiant = e-mail, adresse vérifiée) qu'après saisie du code. Ensuite on se connecte avec e-mail + mot de passe ; le code ne resert que pour « Mot de passe oublié » ou « Recevoir un code par e-mail ». Sans SMTP configuré, on revient à l'ancienne inscription (identifiant e-mail ou pseudo, sans vérification).
- **Adresse reprise d'un écran à l'autre** : l'adresse tapée dans Connexion ou Inscription est transmise (`?email=`) aux pages Code par e-mail, Mot de passe oublié et Inscription.
- **Deux niveaux de compte** (`isVerified`, `src/lib/auth.ts`) :
  - **compte HotteList** : adresse e-mail confirmée + mot de passe (sans SMTP : un mot de passe). Seul lui peut **créer une famille**, **être admin** et créer des comptes gérés ;
  - **compte non vérifié** : tous les autres (comptes invités `User.guest` créés avec un prénom, anciens comptes sans e-mail confirmé). **Aucun mot de passe** : on compte sur le fait que seuls les membres de la famille ont le lien. Il voit la famille, ajoute ses souhaits, réserve, participe, commente, comme tout membre. Il ouvre aussi **Mon profil** : ses listes, son avatar, son nom, et l'encart **« Créer mon compte HotteList »** (e-mail ou identifiant + mot de passe, sur place) ; « Pas Prénom ? **Changer de profil** ».
- **Rester connecté** : un compte non vérifié garde sa session **un an** sur l'appareil (cookie httpOnly) ; en revenant sur le site, on retrouve directement son compte. L'appareil retient aussi les familles ouvertes (localStorage `hl-familles`, `src/components/recent-families.tsx`).
- **Rejoindre une famille ou y revenir** : uniquement via son lien. Un visiteur non connecté (nouvel appareil, cookies effacés, déconnexion) voit « Qui êtes-vous ? » (`src/components/guest-entry.tsx`) :
  - **« Touchez votre nom »** : tous les membres sans compte HotteList (sauf comptes gérés), repris **d'un clic, sans mot de passe**. Un compte HotteList n'apparaît jamais : il se connecte avec son e-mail ;
  - **« Je suis nouveau »** : un seul champ « Votre nom » → compte invité, membre de la famille, connecté. En bas, « Se connecter à HotteList » pour ceux qui ont un compte. Limite : 10 / h par IP ;
  - **« Se connecter avec mon e-mail »**. Connecté mais pas membre : il confirme d'un clic, en cochant au passage ses comptes gérés à ajouter.
- **L'admin ajoute une personne** avec juste un nom (Réglages de la famille → Membres : champ « Ajouter quelqu'un » + Ajouter, toujours visible) : compte non vérifié, sans e-mail ni mot de passe, membre de la famille. Elle le reprend en ouvrant le lien (« Touchez votre nom »).
- **Changer de profil** (compte non vérifié, menu de l'avatar ou Mon profil) : quitte ce profil et ramène sur « Qui êtes-vous ? » de la dernière famille ouverte, pour toucher un autre nom ou en créer un (`switchProfile`, `src/app/actions/guest.ts`).
- **Page de connexion** : si l'appareil a déjà ouvert des familles, un encart « Pas de compte HotteList ? Touchez votre nom dans votre famille » mène à leur page « Qui êtes-vous ? ».
- **Créer son compte HotteList** quand on veut (`/creer-mon-compte`) : bandeau masquable sur la page famille, « Créer mon compte » dans le menu de l'avatar, lien **« Me notifier par e-mail »** en bas des notifications, carte « Créer une famille », ou en ouvrant Mon profil (redirection). Adresse + mot de passe → code `ACCOUNT` (le mot de passe haché attend dans `EmailCode.passwordHash`) → compte HotteList, avec ses listes, réservations et familles ; il disparaît de « Touchez votre nom ». Si l'adresse a déjà un compte : « Me connecter à ce compte » (le compte non vérifié reste dans la famille, à retirer par l'admin s'il fait doublon). Sans SMTP : identifiant + mot de passe, tout de suite.
- **Déconnexion sans compte HotteList** : confirmation qui rappelle qu'on revient par le lien de la famille en touchant son nom.
- **Choix assumé** : quiconque a le lien peut entrer « comme » un membre sans compte HotteList. Créer son compte le protège.
- **Adresse e-mail (facultative)** : ajoutée dans « Mon profil → Mon compte » et enregistrée **seulement une fois confirmée** par un code. Tant qu'elle n'est pas confirmée, elle n'est pas réservée : personne ne peut bloquer l'adresse de quelqu'un d'autre. Une adresse confirmée sert aussi d'identifiant de connexion.
- **Codes par e-mail** : 6 chiffres, valables 10 minutes, 5 essais, à usage unique (un nouveau code annule le précédent), seule l'empreinte HMAC est stockée. Limites : 3 codes / 15 min par adresse, 10 / h par IP. Pour la connexion par code et le mot de passe oublié, la réponse est toujours la même, que l'adresse ait un compte ou non.
- **Connexion par code** (`/connexion-code`) : en option, à côté du mot de passe, jamais obligatoire.
- **Mot de passe oublié** :
  - par e-mail (`/mot-de-passe-oublie`) : code + nouveau mot de passe ; toutes les autres sessions sont fermées ;
  - **n'importe quel membre** de la famille génère, depuis « Membres », un **lien de réinitialisation à usage unique**, valable 24 h, et l'envoie lui-même par SMS ou WhatsApp ;
  - Julien peut aussi lancer `npm run reset-password -- <identifiant>` sur le serveur.
- **Comptes gérés** (enfants) : ni identifiant ni mot de passe, ils n'existent qu'à travers leur gestionnaire. Le bouton **« Lui donner un accès »** les rend autonomes (identifiant + mot de passe provisoire) ; le gestionnaire ne les gère alors plus.
- **Sécurité minimale** : mots de passe hachés (scrypt), seule l'empreinte HMAC des jetons de session et de réinitialisation est stockée, limite de tentatives de connexion (20 / 15 min par IP, 8 par identifiant) et d'inscriptions (5 / h par IP), cookies `httpOnly`, `SameSite=Lax`, `Secure` en HTTPS. Redirections après connexion limitées aux pages du site.

## 5 bis. Confort

- **Confirmations** dans le style du site (plus de fenêtres grises du navigateur).
- **Textes courts** : pas de paragraphes d'explication sous les champs ; les précisions utiles sont dans une info-bulle « i » (`InfoTip`, `src/components/info-tip.tsx`), au survol ou au toucher.
- **Annuler** pendant 7 secondes après : réserver, participer, annuler sa réservation, supprimer un cadeau (suppression « douce » : `deletedAt`, restaurable 10 minutes).
- **Notifications** (cloche) : quelqu'un rejoint un cadeau à plusieurs dont je fais partie, commente un cadeau que j'offre ou dont j'ai parlé, déplace ou retire un souhait que j'avais réservé, lance le tirage du Secret Santa. Jamais rien pour le destinataire du cadeau.
- **Badge « Nouveau »** sur les cadeaux ajoutés par d'autres depuis ma visite précédente (une visite = plus d'une heure d'absence, pour que les badges ne disparaissent pas au premier clic).
- **Cartes des cadeaux** : hauteur fixe avec une photo, plus basses avec une simple illustration ; la photo prend la place qui reste et rétrécit quand il y a une description, dont les 3 premières lignes s'affichent (le texte entier dans la popup). Commentaires signalés par une petite bulle au trait rouge et leur nombre.
- **Sur téléphone** : l'ajout d'un article n'affiche pas l'aperçu et garde les boutons collés en bas de la popup ; la barre de la famille tient sur une ligne (membres qui défilent sur le côté, bascule Cartes / Liste en icônes).
- **Ordre des listes** sur la page famille : la personne tirée au Secret Santa, moi, mes comptes gérés, les autres ; ceux qui n'ont encore **aucun souhait** passent à la fin (même ordre dans l'export).
- **Barre de la page famille** : les membres (raccourcis vers leur liste) et la bascule Cartes / Liste ; elle reste collée en haut pendant le défilement. Les membres se gèrent dans « Réglages de la famille » (plus de bouton « Modifier les membres » dans la barre, depuis le 17 décembre 2026). Tri, budget et « seulement les disponibles » ont été retirés le 16/11 pour alléger.
- **Doublons** : à l'ajout, alerte si le même lien (site + chemin) ou le même titre est déjà dans la liste visible.
- **Partager l'invitation** : partage natif du téléphone, sinon message tout prêt copié.
- **Profil en onglets** (une famille par onglet) : toujours sur mobile, au choix sur ordinateur (mémorisé). On peut lâcher une carte sur un autre onglet pour la déplacer.
- **Installable** sur l'écran d'accueil (manifeste, icônes, plein écran, service worker `public/sw.js` : les fichiers versionnés de `/_next/static/` sont gardés sur l'appareil, la page **Ma hotte** est servie depuis l'appareil puis remise à jour en arrière-plan ; sans réseau, une autre page ouverte (ex. l'appli relancée sur Mes familles) bascule sur Ma hotte ; le reste du site passe toujours par le réseau. Déconnexion ou changement de profil : liste et page effacées de l'appareil). **Proposition d'installation** (`src/components/install-app.tsx`) : une fois connecté (jamais pendant la connexion ou la création de compte), une fenêtre propose d'installer l'application sur téléphone (bouton natif sur Android, gestes Partager → « Sur l'écran d'accueil » sur iPhone) ou de l'ajouter aux favoris sur ordinateur (Ctrl/⌘ + D, ou installation si le navigateur le permet) ; icône « Installer l'application » dans l'en-tête. « C'est fait », l'installation ou l'ouverture en mode application la font disparaître pour de bon ; « Plus tard » la repropose au plus tous les 30 jours (l'icône reste). Mémorisé dans le navigateur (localStorage).
- **Navigation sur téléphone** (`src/components/bottom-bar.tsx`, 8 décembre 2026) : barre d'onglets en bas, à portée de pouce : **Familles · Ma liste · Ma hotte · Alertes**. « Ma liste » ouvre le profil (compte HotteList) ou, pour un compte sans e-mail, sa liste dans la dernière famille ouverte. L'onglet Ma hotte porte le nombre de cadeaux encore à gérer (aussi sur ordinateur : « Ma hotte · 5 »). Les alertes s'ouvrent vers le haut. En haut ne restent que le logo, l'installation et l'avatar.
- **En-tête bas** (`compact` de `FestiveHeader`) partout sauf l'accueil Mes familles.
- **Familles garde sa place** (14 décembre 2026) : l'onglet Familles (et « Mes familles » du menu sur ordinateur) ramène à la dernière page ouverte dans les familles (localStorage `hl-onglet-familles`, `useFamiliesHref` de `bottom-bar.tsx`) ; le toucher quand on y est déjà ramène à la liste des familles. En haut de la page d'une famille, **« ‹ Mes familles »** (`.hero-back`).
- **Notifications cliquables** vers l'endroit précis : commentaire ou mention → popup du cadeau, descendue aux commentaires, dernier commentaire surligné (`?cadeau=ID&voir=commentaires`) ; souhait supprimé ou retiré → liste de la personne dans la famille (`#p-<id>`) ; tirage du Secret Santa → l'encart (`#secret-santa`). Point rouge sur les non lues, chevron « › » sur celles qui mènent quelque part.
- **Téléphone, revue du 13 décembre 2026** : une popup ouverte masque la barre d'onglets (ses boutons du bas restent visibles) ; page famille sans le bloc « Lien de la famille » (le bouton « Partager l'invitation » suffit) et « Réglages » en court ; encart Secret Santa sans le dessin du cadeau ; affichage **Liste** par défaut tant qu'on n'a pas choisi ; menu de l'avatar réduit à Mon compte et Se déconnecter (le reste est dans la barre du bas, classe `hide-phone`) ; illustration de la popup d'un cadeau moins haute (170 px) ; plus de ligne « Astuce » sous les commentaires (texte d'exemple « @prénom pour prévenir quelqu'un »).
- **Pas de « Prix libre »** : sans prix, rien ne s'affiche.
- **L'appli installée s'ouvre sur `/ouvrir`** (dernière famille). iPhone garde l'adresse de départ du jour de l'installation : il faut réinstaller l'icône pour en profiter.
- **Réglages de la famille**, dans l'ordre : nom, événement, lien (une ligne), Secret Santa (admin), Télécharger les listes (une ligne), **Membres** (une ligne repliée : nombre, petits avatars, « Voir la liste » ; champ « Ajouter quelqu'un » toujours visible pour l'admin ; liste dépliée d'office pour les non-admins), comptes gérés, Quitter la famille.
- **Télécharger** (icône bleutée tout en bas de la page famille, et dans les Réglages de la famille) : toutes les listes en **PDF** (A4 aux couleurs du site, une partie par personne, liens cliquables ; `src/lib/export-pdf.ts`, pdfkit, polices `src/assets/fonts/`) ou en **Excel** (feuille « Toutes les listes » + une feuille par personne : type, cadeau, prix, coup de cœur, statut, site, lien, description, commentaires ; `src/lib/export-xlsx.ts`, exceljs). Le contenu passe par `giftsVisibleTo` : exactement ce que la personne voit sur le site (rien sur les réservations de sa propre liste).

## 5 ter. Mentions dans les commentaires

- En tapant **`@`** dans un commentaire, une liste propose les membres de la famille (avatar + prénom) ; flèches, Entrée ou Tab pour choisir. On peut aussi taper le nom à la main : `@Michou`, `@papiMichou` ou `@Papi Michou` sont reconnus (sans accents, majuscules ni espaces).
- Stockage : `@[Libellé](idUtilisateur)` dans le texte du commentaire. Libellé = prénom, ou prénom + initiale du nom en cas d'homonymes (`lib/mentions.ts`, testé).
- **Le serveur recalcule toujours les mentions** à partir du texte tapé et de sa propre liste autorisée : membres avec un compte, **jamais le destinataire du cadeau** (les comptes gérés non plus). Une mention trafiquée côté navigateur redevient du texte.
- Effet : notification dans la cloche (« Claire vous a mentionné sur « Casque » pour Julien : … ») et **e-mail** si l'adresse est confirmée et que le réglage « M'envoyer un e-mail quand quelqu'un me mentionne » est actif (Mon compte, activé par défaut). L'e-mail montre la carte du cadeau (image, titre, prix, pour qui, famille) et le commentaire encadré, la mention de la personne surlignée en doré, avec un bouton « Voir le cadeau et répondre ». Limite : 30 e-mails de mention par heure et par auteur.
- Affichage : mentions en surbrillance dans les commentaires ; la sienne en doré.

## 6. Fin de l'événement : archivage automatique

- Chaque famille a un **événement** (`eventName`, « Noël » par défaut) et une **date** (25 décembre par défaut), modifiables par l'admin. Changer la date relance le rappel J-7.
- **Dès le lendemain** (heure de Paris), un encart sur la page famille : « C'est fini pour Noël ! Merci à tous », avec le jour où les cadeaux iront dans « Années passées ». Aucun compteur (il laissait deviner les idées secrètes). Un admin peut ne pas attendre : bouton **« Archiver les cadeaux »** (`archiveNow`, avec confirmation), même effet que l'archivage automatique.
- **7 jours après l'événement** (`ARCHIVE_DELAY_DAYS`, `src/lib/event-cycle.ts`), `closeEvent` (`src/lib/event-archive.ts`) fait tout en une transaction : les cadeaux réservés ou à plusieurs reçoivent `archivedAt`, `archiveYear`, `archiveEvent` et quittent les listes ; les autres restent ; le **tirage du Secret Santa se termine** (l'option reste activée) ; une ligne `EventArchive` est créée, qui empêche toute double clôture.
- **Déclenchement** : `src/instrumentation.ts`, au démarrage du serveur puis toutes les heures (pas de cron), et par sécurité à l'ouverture de la page famille.
- **Noël est reconduit** au même jour de l'année suivante (titre contenant « Noël », ou date du 25 décembre). **Autre événement** : encart « Quel est le prochain événement ? » pour l'admin (Noël déjà rempli), « Un admin va choisir » pour les autres.
- **Changer d'événement avant les 7 jours**, une fois la date passée, archive d'abord l'ancien.
- **Popup « Noël 2026, c'est rangé ! »** (`ArchiveNews`, dans `FestiveHeader`), une seule fois par membre (`Membership.archiveSeenId`) : cadeaux archivés, prochain rendez-vous, « Voir les cadeaux ». Pas pour qui est arrivé après, ni sur Ma hotte (page gardée sur l'appareil).
- **Choix assumé** : l'archive montre aussi à chacun les idées secrètes réservées pour lui, puisque l'événement est passé.
- **Années passées** (`/f/[slug]/archives?evenement=Noël 2026`) : un événement à la fois, choisi en haut, puis par personne. On voit qui a offert quoi, sauf sur ses propres cadeaux.
- Entre deux événements, l'encart Secret Santa est masqué tant que le prochain est à plus de 90 jours et qu'aucun tirage n'est lancé (toujours possible dans les Réglages).
- **Rappel J-7** par e-mail (script `npm run rappels`, cron quotidien), une seule fois par événement.

## 7. Modèle de données

Les noms dans le code sont en anglais (`prisma/schema.prisma`).

```
User           id, firstName, lastName?, login? (unique, vide pour un compte géré ou invité), passwordHash?, avatarColor, avatar? (« 07 »), avatarBg? (clé du fond), guest, managedById?, email? (unique), emailVerifiedAt?, emailReminders, emailMentions
Session        id (empreinte du jeton), userId, expiresAt
Family         id, name, slug unique avec suffixe aléatoire (ex. famille-leroy-7kq2), createdById, eventName (défaut « Noël »), eventDate, reminderSentFor?, santaMode
Membership     userId, familyId, role (ADMIN | MEMBRE), nickname?, joinedAt, lastSeenAt?, prevSeenAt?, archiveSeenId?   — unique (userId, familyId)
Gift           id, familyId, recipientId, createdById, kind (SOUHAIT | IDEE),
               title, description?, url?, price?, imageUrl? (adresse https ou « illu:<clé> »), siteOrigin?, favorite, position,
               takeMode (AUCUN | SEUL | A_PLUSIEURS), contentUpdatedAt, archivedAt?, archiveYear?, archiveEvent?, deletedAt?
GiftParticipant giftId, userId, createdAt, status (A_ACHETER | ACHETE | EMBALLE — visible par ce participant seul)
Comment        id, giftId, authorId, text (mentions : @[Libellé](id)), createdAt
PasswordResetToken id (empreinte), userId, expiresAt, usedAt?
EmailCode      id, userId, email, purpose (VERIFY | LOGIN | RESET | SIGNUP | ACCOUNT), codeHash, passwordHash? (ACCOUNT), attempts, expiresAt, usedAt?
Notification   id, userId, text, link?, readAt?
EventArchive   id, familyId, eventName, eventDay (AAAA-MM-JJ), year, giftCount, archivedAt   — unique (familyId, eventDay)
SecretSanta    id, familyId, createdById, budget?, createdAt
SecretSantaAssignment santaId, giverId, receiverId, revealedAt?     — un seul cercle : personne ne se tire soi-même
```

`contentUpdatedAt` ne bouge que si le titre, le lien, le prix ou la description changent : c'est ce qui déclenche « modifié depuis votre réservation ».

## 8. Règles de visibilité et de droits (le cœur du projet)

Toutes les lectures passent par `giftsVisibleTo(viewer, gifts)` (`src/lib/visibility.ts`, module pur couvert par les tests). Les données cachées ne sont **jamais envoyées** au navigateur. Les cadeaux archivés sont exclus.

- **Je suis le destinataire** : je ne vois que mes SOUHAITS, sans participants, sans statut, sans commentaires. Les IDÉES ajoutées pour moi n'existent pas pour moi.
- **Je suis le gestionnaire du destinataire** : je vois tout, y compris les idées des autres, et je peux créer, modifier, supprimer, déplacer et copier ses SOUHAITS.
- **Autre membre** : je vois tout ; je peux réserver, participer, commenter et ajouter des idées.
- **Mode discret** (case dans la popup « Une idée pour … », **cochée par défaut**, à droite des boutons « Ajouter l'idée » / « Annuler », au-dessus d'eux sur téléphone ; explication dans l'info-bulle) : cochée, c'est une IDÉE, cachée au destinataire. Décochée, elle est enregistrée comme un **SOUHAIT** de sa liste : visible de tous, destinataire compris, sans auteur affiché, comme s'il l'avait écrit ; elle se modifie ensuite comme ses souhaits (destinataire ou gestionnaire). `createdById` garde l'auteur réel.
- **Idées discrètes bien visibles** pour les autres : carte à bordure pointillée bleu nuit sur fond bleuté, badge « Discret · Prénom » avec un œil barré ; en mode liste, liseré bleu nuit et pastille « Discret ».

Droits d'écriture vérifiés côté serveur, dans chaque action :
- Réserver, participer, commenter : interdit sur un cadeau dont je suis le destinataire.
- Mentionner : seulement des membres avec un compte, jamais le destinataire du cadeau (vérifié côté serveur).
- Modifier ou supprimer un SOUHAIT : le destinataire ou son gestionnaire.
- Modifier ou supprimer une IDÉE : son auteur.
- Créer un lien de réinitialisation du mot de passe : **tout membre**, pour n'importe quel autre membre, **admin compris** (au cas où l'admin lui-même aurait perdu son accès).
- Retirer quelqu'un de la famille (ex. un doublon) : **admin** de la famille. On ne peut pas retirer le dernier admin. La personne retirée garde son compte ; ses comptes gérés partent avec elle et ses réservations dans la famille sont libérées (comme quand on quitte la famille).
- Statut d'achat : seulement le participant lui-même, et lui seul le voit.
- Secret Santa (activer, lancer, refaire, couper) : admin. Chaque participant ne reçoit que son propre tirage.
- **Pseudo dans la famille** : chaque membre peut changer le nom sous lequel n'importe quel membre apparaît dans cette famille (clic sur le titre de sa liste, ex. « Dominique » → « Maman ») ; vide = retour au prénom. Le pseudo sert partout dans la famille : titres, puces, réservations, commentaires, @mentions, notifications, tirage au sort, archives. Le vrai prénom reste affiché en petit.
- Changer le titre ou la date de l'événement, renommer la famille (aussi d'un clic sur le nom en haut de la page), régénérer le lien, nommer ou retirer un admin : admin de la famille. Une famille garde toujours au moins un admin. **Seul un compte complet peut être nommé admin** (le bouton n'apparaît pas pour les autres ; vérifié côté serveur). Dans « Membres », un membre sans compte HotteList est marqué « Sans compte » et n'a pas de bouton « Mot de passe oublié ».
- Créer une famille : compte complet (sinon la carte « Créer une famille » propose de créer son compte ou de confirmer son e-mail).

## 9. Profil : déplacer ou copier un souhait

- Page `/profil` : une colonne par famille, plus un sélecteur pour les comptes que je gère (`/profil?pour=ID`).
- **Glisser** une carte vers une autre famille la **déplace** : à la souris, on l'attrape n'importe où (dès 6 px) ; **au doigt, appui long** (350 ms, petite vibration) n'importe où sur la carte, sinon le geste fait simplement défiler la page (`MouseSensor` + `TouchSensor` de dnd-kit, cartes en `touch-action: manipulation`). Au clavier, par la poignée. **Maintenir Alt / Option** pendant le glisser, ou utiliser le menu « ⋯ → Copier vers… », la **copie**. Le menu propose aussi « Déplacer vers… » (accessible sans souris).
- **Copier** crée un souhait indépendant, sans réservation ni commentaire.
- **Déplacer** ne révèle rien : toujours autorisé, sans avertissement. Le souhait part avec ses réservations et commentaires ; ceux qui l'avaient réservé reçoivent une **notification** (cloche dans l'en-tête). Si l'un d'eux n'est pas membre de la famille d'arrivée, il ne pourrait plus voir le souhait : sa participation est libérée et sa notification le lui dit.
- L'ordre dans une colonne se change aussi par glisser-déposer.

## 10. Routes

| Route | Contenu |
|---|---|
| `/` | Page d'accueil publique (connecté : Mes familles). Les anciens liens `/?next=` et `/?email=` mènent à `/connexion` |
| `/connexion` | Connexion |
| `/inscription` | Création de compte |
| `/creer-mon-compte` | Un invité crée son compte (`?next=`, `?pour=notifications`) |
| `/familles` | Mes familles, création d'une famille |
| `/profil` | Mes listes par famille (colonnes ou onglets), comptes gérés, Mon compte |
| `/courses` | Ma hotte (liste à cocher, marche hors ligne) |
| `/ouvrir` | Entrée de l'appli installée : dernière famille ouverte sur l'appareil (cookie `hl-derniere-famille`), sinon la seule famille, sinon Mes familles |
| `/api/courses` | GET : mes courses ; POST : cocher / décocher (`{ changes: [{ giftId, done }] }`) |
| `/f/[slug]/archives` | Années passées |
| `/f/[slug]` | Page famille avec tous les souhaits ; c'est aussi le lien d'invitation (« Qui êtes-vous ? » pour un visiteur) |
| `/f/[slug]?cadeau=ID` | Popup d'un cadeau |
| `/f/[slug]/export?format=pdf\|xlsx` | Téléchargement de toutes les listes de la famille (membres uniquement) |
| `/reinitialiser/[token]` | Choisir un nouveau mot de passe (lien créé par un membre) |
| `/mot-de-passe-oublie` | Mot de passe oublié par code e-mail |
| `/connexion-code` | Connexion par code e-mail |
| `/partager` | Arrivée par « Partager » depuis une autre appli (`?title=&text=&url=`) : ajout prérempli à ma liste |
| `/api/apercu-lien` | Renvoie titre, adresse de l'image, prix, devise, nom du site et statut de lecture d'un lien collé (connecté uniquement) |

## 11. Points sensibles

1. **Lecture des liens** : délai et taille maximum, blocage du réseau local à la connexion ; les sites changent leurs pages : `npm run lien -- --check` pour le repérer.
2. **Réservations simultanées** : mise à jour conditionnelle `takeMode = AUCUN` dans une transaction : une seule réservation passe, l'autre reçoit « Quelqu'un vient de s'en occuper ».
3. **Souhait modifié après réservation** : « Modifié depuis votre réservation » sur la carte et dans la popup.
4. **Inscription ouverte** : limite d'inscriptions et d'arrivées d'invités par IP.
5. **Sauvegardes** : `deploy/backup.sh` (cron quotidien, `sqlite3 .backup`, 30 jours), lancé aussi avant chaque mise à jour.

## 12. Déploiement

Guide pas à pas : [`docs/deploiement.md`](deploiement.md). En bref : utilisateur `hottelist` avec Node 24 via nvm, code dans `/opt/hottelist`, `.env` (`DATABASE_URL="file:../data/hottelist.db"`, `AUTH_SECRET`, `APP_URL`, `PORT=9000`), service `deploy/hottelist.service`, bloc Caddy `deploy/Caddyfile.example`, mises à jour avec `deploy/deploy.sh`.

## 13. Étapes de construction

Toutes livrées le 9 novembre 2026 : socle, familles, cadeaux et visibilité, réservations, comptes gérés, profil, lecture des liens, fin de l'événement, finitions (mode liste, filtre « disponibles », mobile, réinitialisation, systemd, Caddy, sauvegardes).

## 14. Pistes pour plus tard

- Transférer la gestion d'un compte géré à un autre adulte.
- Secret Santa avec exclusions (ex. ne pas tirer son conjoint).

## 15. Détails d'interface (24 novembre 2026)

- **Pas de textes d'exemple évidents** dans les champs (« Ex. Famille Leroy », « vous@exemple.fr », « 0 »…) : l'étiquette suffit. Seuls restent ceux qui tiennent lieu d'étiquette (« Ajouter quelqu'un : son nom », « Adresse de l'image »).
- **Création d'une famille** : « Date de l'événement », puis sur une ligne l'icône (sapin pour Noël, gâteau pour un anniversaire, calendrier sinon), « Pour Noël » et « Modifier ».
- **Popup d'un souhait** : photo de 340 px de haut au plus (220 px sur téléphone), en entier.
- **Illustrations** : fond uni (sans points), couleur par thème : bleu pour le numérique et l'électronique, vert pour la nature, rose pour la mode et la beauté, abricot pour la cuisine, lavande pour la lecture et les loisirs créatifs, turquoise pour les sorties, voyages et le sport, jaune pour les jeux, sable pour la maison.
- **Pages sans session sur ordinateur** : bloc logo / famille dans le haut du panneau bordeaux, forêt collée en bas, sans la vague crème (gardée sur téléphone, où le panneau est au-dessus de la page).

## 16. Journal d'activité

Une ligne courte dans la console du serveur à chaque événement marquant, à l'heure de Paris (`src/lib/activity.ts`), pour voir quand le site sert :

```
[24/11/2026 16:17] souhait  « Casque audio sans fil Sony WH-1000XM5 noir éditio… » pour Julien · Famille Leroy
[24/11/2026 16:17] idée     « Coffret de thés » pour Maman · Famille Leroy (par Julien)
[24/11/2026 16:17] famille  « Les cousins » créée par Julien
[24/11/2026 16:17] arrivée  Sophie rejoint Famille Leroy (sans compte)
[24/11/2026 16:17] arrivée  Tonton Marc ajouté·e à Famille Leroy par Julien
```

Seulement : souhait ou idée créés, famille créée, arrivée dans une famille (par le lien avec ou sans compte, à l'inscription, ou ajout par l'admin), événement archivé. Titres coupés à 50 caractères. Les lectures de liens gardent leur propre ligne `[apercu-lien]`.

## 17. Lien d'invitation

- **Affichage du lien** (`CopyLink`) : le domaine en petit et grisé, raccourci en premier si la place manque ; la fin (`f/famille-leroy-7kq2`) en gras, toujours lisible. Un clic sur le lien l'affiche en entier (coupé après les « / » et « . »), sélectionné d'un coup ; « Copier » à côté.
- **Famille toute neuve** (personne d'autre que son créateur et ses comptes gérés) : encart **« Invitez votre famille »** en haut de la page (`InviteCard`) avec le lien et « Partager l'invitation » (partage du téléphone, sinon message copié), WhatsApp, SMS, E-mail. Le lien et le bouton de partage de l'en-tête sont alors masqués (pas de doublon) ; ils reviennent dès que quelqu'un a rejoint.

## 18. Revue de l'interface (17 décembre 2026)

- **Cadeaux déjà réservés par quelqu'un d'autre** : repliés en bas de chaque liste, « Déjà réservés (n) », en cartes comme en liste. Les cadeaux à plusieurs et ceux que j'offre restent visibles.
- **Un seul bouton d'ajout par personne**, à côté de son nom (« + » sur téléphone) ; liste vide : une zone à toucher.
- **Liste sur téléphone** : un cadeau par ligne, une action à droite (« Réserver » ou « Participer ») ; « À plusieurs » et « Annuler » sont dans la popup. Classes `hide-phone` / `only-phone`.
- **Secret Santa découvert**, sous 1024 px : une ligne « Vous offrez à … · budget » (`.santa-line`), avec « Revoir le tirage » en icône. Sur ordinateur, l'encart de côté. Un budget saisi en chiffres s'affiche en euros.
- **Popup d'un cadeau** : titre en Inter, « Je le réserve » et « Participer » en rouge plein. La fermer revient en arrière dans l'historique (`history` dans `family-board.tsx`) : le bouton Retour ne la rouvre plus. Arrivé par un lien direct, on reste dans la famille. « Annuler », dans le message du bas, marche aussi popup ouverte.
- **Partager l'invitation** : partage natif au doigt ; sur ordinateur, fenêtre avec le lien, WhatsApp et E-mail (le lien n'est plus affiché dans l'en-tête).
- **Mes familles** : « n cadeaux à gérer » et « n nouveautés » depuis ma dernière visite. Ce qui concerne ma propre liste n'est jamais compté (une idée secrète ne doit pas se deviner).
- **Onglet « Ma liste » d'un invité** : bon dès la première visite, allumé quand sa liste est à l'écran.
- **Mon profil** : explications dans l'info-bulle de « Mes souhaits ».
- **Avatar de l'en-tête** : si son fond est de la couleur de l'en-tête, teinte plus claire (sans contour).

## 19. Page d'accueil publique (17 décembre 2026)

- **`/` présente le site** avant de demander quoi que ce soit ; la connexion a sa page, `/connexion`. Un seul bouton principal, « Créer ma famille » (→ `/inscription`). Un lien de famille n'y passe jamais ; un utilisateur connecté va droit à ses familles ; l'appli installée sans session ouvre `/connexion`.
- **Dans l'ordre** : la famille dans la neige (10 personnages de `public/avatars`, une envie dans une bulle) ; « Sophie ne se doute de rien » (la même liste vue par elle ou par les autres, à essayer) ; trois étapes ; un Secret Santa à essayer ; « On s'y met ? » avec la grande hotte.
- **Déjà venu sur cet appareil** (`hl-familles`) : bouton « Revenir dans … » sous le bouton principal.
- **Connexion, inscription, code par e-mail, mot de passe** : une seule carte dans la neige (`SnowLayout`), sans onglets ni panneau de présentation. L'invitation d'une famille et « Créer mon compte » d'un invité gardent leur mise en page (`AuthLayout`).
- **Code** : `src/app/page.tsx`, `src/components/accueil/`, `src/styles/accueil.css`. Ciel `#DFEBE6`, neige blanche, le reste vient de `tokens.css`. Animations coupées si l'appareil demande moins de mouvement. Aucune image ni police en plus.
- Le site reste **invisible des moteurs de recherche** (`robots: noindex`, `src/app/layout.tsx`).
