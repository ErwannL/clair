# CLAIR

CLAIR explique en langage simple les courriers administratifs français. Les données sensibles
(numéro fiscal, sécurité sociale, IBAN, adresse, email, téléphone, identifiants de dossier, noms) sont masquées **dans le
navigateur**, avant tout envoi à une IA. L'application est pour l'instant 100 % côté client.

## Installation

Prérequis : Node.js 22+.

```bash
npm ci
```

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement Vite |
| `npm run build` | Typage puis build de production (`dist/`) |
| `npm run preview` | Sert le build sur le port 4173 |
| `npm run lint` | ESLint (flat config, typescript-eslint) |
| `npm run typecheck` | `tsc --noEmit` (TypeScript strict) |
| `npm test` | Tests unitaires et composants (Vitest, Testing Library) |
| `npm run e2e` | Tests Playwright (chromium) ; build + preview lancés automatiquement |

Pour les tests e2e, installer une fois le navigateur : `npx playwright install --with-deps chromium`.

## Variables d'environnement

Aucune n'est requise. Voir `.env.example`.

- `PW_CHROMIUM_PATH` (optionnelle, e2e) : chemin d'un Chromium déjà installé, ex. `/opt/pw-browsers/chromium`.
- `PW_PORT` (optionnelle, e2e et démo) : port du serveur de prévisualisation (4173 par défaut).
- `PW_REUSE=1` (optionnelle) : réutilise un serveur déjà lancé sur ce port au lieu d'en démarrer un nouveau.

## Masquage (`src/lib/redact.ts`)

`redact(text)` renvoie `{ text, findings }`. Chaque `Finding` contient `type`, `original`, `start`, `end`.
La détection est heuristique : relisez toujours le texte masqué.

## Import, explication et exemples (lot 2)

Tout reste dans le navigateur : aucun appel réseau n'est fait avec le contenu du courrier.

- **Import** (`src/lib/extract.ts`, `src/components/Importer.tsx`) : glisser-déposer ou « Choisir un fichier » (PDF, JPG, PNG, WEBP, 10 Mo max), ou texte collé. Les PDF passent par `pdfjs-dist` (couche texte ; les pages scannées sans texte passent par l'OCR). Les images passent par `tesseract.js` (langue `fra`, import dynamique, barre de progression). L'extraction est derrière l'interface `TextExtractor` (`createExtractor(backends)`) pour pouvoir être mockée.
- **Pipeline** : texte extrait -> `redact()` -> **seul le texte masqué** est passé à `Explainer.explain()`. L'écran résultat liste ce qui a été masqué.
- **Explication** (`src/lib/explain/`) : interface `Explainer` et implémentation locale à règles `ruleExplainer` (catégorie par mots-clés, dates FR, montants, base de connaissances prudente par catégorie). Texte non reconnu : catégorie `autre`, confiance `basse`.
- **Avertissement** : composant `Disclaimer`, visible sur l'écran résultat et en pied de page, avec liens vers france-services.gouv.fr et justice.fr.
- **Exemples fictifs** : `src/fixtures/` (6 courriers, un par catégorie), chargés via « Essayer avec un exemple fictif ».

Limites connues : détection heuristique (relire le texte masqué) ; l'OCR est limité à 5 pages par PDF et dépend de la netteté de l'image ; seuls les formats de date français sont reconnus.

## Réponse, pages légales et consentement (lot 3)

- **Modèles de réponse** (`src/lib/templates/`, `src/components/ResponseEditor.tsx`) : `generateResponse(explanation, type, now)` produit une lettre française formelle selon la catégorie et le type (envoi de pièces, délai de paiement, contestation, explications ; amende : requête en exonération ; bail : réponse au propriétaire). Seuls la catégorie, la date limite et la valeur du montant sont repris ; les champs sensibles restent des `[Votre nom]`, `[Votre adresse]`, `[Référence du dossier]`… à compléter. Aucune donnée du texte masqué n'est réinjectée. L'éditeur conserve les modifications ; changer de type après édition demande confirmation. Boutons Copier et Télécharger (.txt).
- **Pages légales** : routage par hash maison (`src/lib/router.ts`) : `#/`, `#/mentions-legales`, `#/confidentialite`, `#/cgu`, liens dans le pied de page. Les champs éditeur, directeur de publication, hébergeur et contact RGPD sont `[À COMPLÉTER]` (décision humaine en attente).
- **Non-conservation** : par défaut rien n'est stocké (ni localStorage, ni IndexedDB). `saveIfConsented` (`src/lib/storage.ts`) ne fait rien si `consent` est faux (voir lot 6 pour l'historique). « Effacer tout » vide texte, résultat et réponse.

## Rappel .ics, historique et catégories (lot 6)

- **Rappel** (`src/lib/ics.ts`) : bouton « Ajouter un rappel à mon agenda (.ics) » sur la carte Date limite. Fichier RFC 5545 (CRLF, lignes pliées à 75 octets, échappement, UID unique, DTSTAMP UTC, journée entière, alarmes -P3D et -P1D). Le résumé est générique (« Date limite : courrier <catégorie> ») ; la description reprend les étapes et l'avertissement « information générale ».
- **Historique** (`src/lib/storage.ts`, `src/components/History.tsx`) : uniquement si la case de consentement est cochée avant l'analyse. Clé `localStorage` `clair.historique.v1` ; ne stocke que id, date d'analyse, catégorie, expéditeur générique, résumé, date limite, montant et étapes, jamais le texte du courrier (brut ou masqué) ni les éléments masqués. Tri par date limite la plus proche, filtre par catégorie, suppression par entrée ou totale, export .ics. « Effacer tout » ne supprime pas l'historique.
- **Catégories** : badge coloré (contraste AA vérifié par test) sur le résultat et dans l'historique (`src/lib/categories.ts`).

## Direction artistique (« L'aube sur le courrier »)

- **Styles** : `src/styles/` (`tokens.css` = jetons nuit et aube, `base.css`, `site.css`, `app.css`, `fonts.css`). Thème nuit par défaut ; thème aube via `prefers-color-scheme: light` ou la bascule de l'en-tête (état en mémoire, rien n'est écrit dans le stockage du navigateur).
- **Polices auto-hébergées** (aucun CDN) : `@fontsource-variable/bricolage-grotesque`, `@fontsource/instrument-serif`, `@fontsource-variable/inter` (sous-ensemble latin).
- **Animations** : CSS seul, sans bibliothèque ; `prefers-reduced-motion` donne un état final statique. View Transitions API en amélioration progressive.
- **Accessibilité** : `e2e/a11y.spec.ts` lance axe (`wcag2a`, `wcag2aa`, `wcag21aa`) sur l'accueil, le résultat, le modèle de réponse et une page légale, en thème nuit et aube.
- **Navigateurs e2e** : Chromium, Firefox et WebKit (`npx playwright install --with-deps chromium firefox webkit`).

## Reconnaissance de texte (OCR)

La reconnaissance de texte (tesseract.js, français) est servie par l'application : le build copie le worker, le cœur WASM et les données `fra` dans `dist/tesseract/`. Aucune requête vers un CDN ni un tiers. Premier OCR : environ 5 Mo puis cache, 5 à 30 s par page. Chaque page de PDF sans texte (scan) est lue par OCR, 5 pages max ; les pages avec texte gardent leur texte.
