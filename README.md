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
