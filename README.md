# CLAIR

CLAIR explique en langage simple les courriers administratifs français. Les données sensibles
(numéro fiscal, sécurité sociale, IBAN, adresse, email, téléphone) sont masquées **dans le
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

## Masquage (`src/lib/redact.ts`)

`redact(text)` renvoie `{ text, findings }`. Chaque `Finding` contient `type`, `original`, `start`, `end`.
La détection est heuristique : relisez toujours le texte masqué.

## Import, explication et exemples (lot 2)

Tout reste dans le navigateur : aucun appel réseau n'est fait avec le contenu du courrier.

- **Import** (`src/lib/extract.ts`, `src/components/Importer.tsx`) : glisser-déposer ou « Choisir un fichier » (PDF, JPG, PNG, WEBP, 10 Mo max), ou texte collé. Les PDF passent par `pdfjs-dist` (couche texte ; un PDF scanné sans texte donne un message clair). Les images passent par `tesseract.js` (langue `fra`, import dynamique, barre de progression). L'extraction est derrière l'interface `TextExtractor` (`createExtractor(backends)`) pour pouvoir être mockée.
- **Pipeline** : texte extrait -> `redact()` -> **seul le texte masqué** est passé à `Explainer.explain()`. L'écran résultat liste ce qui a été masqué.
- **Explication** (`src/lib/explain/`) : interface `Explainer` et implémentation locale à règles `ruleExplainer` (catégorie par mots-clés, dates FR, montants, base de connaissances prudente par catégorie). Texte non reconnu : catégorie `autre`, confiance `basse`.
- **Avertissement** : composant `Disclaimer`, visible sur l'écran résultat et en pied de page, avec liens vers france-services.gouv.fr et justice.fr.
- **Exemples fictifs** : `src/fixtures/` (6 courriers, un par catégorie), chargés via « Essayer avec un exemple fictif ».

Limites connues : détection heuristique (relire le texte masqué) ; l'OCR charge ses fichiers de langue et son moteur WASM depuis le CDN par défaut de tesseract.js (le contenu de l'image ne quitte pas le navigateur) ; PDF scannés non OCRisés automatiquement ; seuls les formats de date français sont reconnus.
