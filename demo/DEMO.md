# Démo CLAIR

CLAIR explique en langage simple les courriers administratifs français (CAF, impôts, URSSAF,
assurance, bail, amende), masque les données sensibles dans le navigateur et propose un modèle
de réponse éditable. Cette démo est un parcours Playwright automatisé qui produit une vidéo
(1280×720) et des captures de chaque page et état. **Tous les courriers sont fictifs**
(`src/fixtures/`).

## Lancer la démo

```bash
npm ci
npx playwright install --with-deps chromium
npm run demo
# avec un Chromium déjà installé :
PW_CHROMIUM_PATH=/opt/pw-browsers/chromium npm run demo
```

Le build et le serveur de prévisualisation sont lancés automatiquement. Les sorties sont dans
`demo/screenshots/` (versionné) et `demo/video/demo.webm` (non versionné). La vidéo exige ffmpeg
(`npx playwright install ffmpeg` si besoin hors CI).

## Récupérer l'artifact

Le workflow GitHub Actions « demo » (`.github/workflows/demo.yml`) tourne à chaque push et
manuellement (« Run workflow »). Ouvrir l'exécution, section Artifacts, télécharger `clair-demo`
(captures + vidéo).

## Parcours

Accueil vide, texte collé, résultat, les 6 exemples fictifs, modèle de réponse (avec édition
d'une ligne), erreurs d'import (.txt, fichier de plus de 10 Mo), 3 pages légales, « Effacer
tout », puis accueil et résultat sur mobile (iPhone 13, 390×844), puis (bureau) historique avec
consentement, filtre par catégorie, rappel .ics et suppression d'une entrée, les dialogues de
confirmation (changement de type de réponse après édition, « Tout supprimer l'historique »), un toast
de statut, et le thème aube (accueil et résultat). La capture 01 montre le hero au moment lisible de
l'animation ; les captures pleine page de l'accueil (18, 29) sont faites en mouvement réduit, avec
l'illustration à l'état final.

## Captures

| | |
|---|---|
| Accueil vide<br>![](screenshots/01-accueil-vide.png) | Texte collé<br>![](screenshots/02-texte-colle.png) |
| Résultat (texte collé)<br>![](screenshots/03-resultat-texte-colle.png) | Exemple amende<br>![](screenshots/04-exemple-amende.png) |
| Exemple CAF<br>![](screenshots/05-exemple-caf.png) | Exemple impôts<br>![](screenshots/06-exemple-impots.png) |
| Exemple URSSAF<br>![](screenshots/07-exemple-urssaf.png) | Exemple assurance<br>![](screenshots/08-exemple-assurance.png) |
| Exemple bail<br>![](screenshots/09-exemple-bail.png) | Modèle de réponse<br>![](screenshots/10-reponse-modele.png) |
| Réponse éditée<br>![](screenshots/11-reponse-editee.png) | Erreur : type non supporté<br>![](screenshots/12-erreur-fichier-non-supporte.png) |
| Erreur : fichier > 10 Mo<br>![](screenshots/13-erreur-fichier-trop-gros.png) | Mentions légales<br>![](screenshots/14-page-mentions-legales.png) |
| Confidentialité<br>![](screenshots/15-page-confidentialite.png) | CGU<br>![](screenshots/16-page-cgu.png) |
| Après « Effacer tout »<br>![](screenshots/17-apres-effacer-tout.png) | Mobile : accueil<br>![](screenshots/18-mobile-accueil.png) |
| Mobile : résultat<br>![](screenshots/19-mobile-resultat.png) | Historique (3 entrées)<br>![](screenshots/20-historique.png) |
| Historique filtré (CAF)<br>![](screenshots/21-historique-filtre-caf.png) | Rappel .ics (carte Date limite)<br>![](screenshots/22-rappel-ics.png) |
| Historique après suppression<br>![](screenshots/23-historique-apres-suppression.png) | Thème aube : accueil<br>![](screenshots/24-theme-aube-accueil.png) |
| Dialogue : supprimer l'historique<br>![](screenshots/25-dialogue-supprimer-historique.png) | Dialogue : remplacer la lettre<br>![](screenshots/26-dialogue-changement-type.png) |
| Toast de téléchargement<br>![](screenshots/27-toast-telechargement.png) | Thème aube : résultat et réponse<br>![](screenshots/28-theme-aube-resultat.png) |
| Accueil complet (mouvement réduit)<br>![](screenshots/29-accueil-page-complete.png) | |

## Ce qui ne marche pas encore

Limites connues du produit (liste honnête, à jour) :

**OCR (photos et PDF scannés)**

- Au plus **5 pages OCRisées par PDF** (celles sans couche texte) ; au-delà, un avertissement s'affiche.
- La qualité dépend de la netteté : une photo floue ou de travers donne un texte erroné. **Relire le
  texte reconnu avant d'analyser.**
- Le **premier OCR est lent** (environ 5 Mo à charger, puis 5 à 30 s par page) ; ensuite le moteur est en cache.
- **Français uniquement** ; l'écriture manuscrite est mal reconnue.

**Masquage heuristique (à relire toujours)**

- Les noms sont détectés après une civilité, sur une ligne « destinataire », ou en milieu de phrase si un
  prénom courant (environ 390) est suivi d'un nom. Un **prénom rare + nom en minuscules, un nom seul ou un
  surnom ne sont pas masqués**.
- Les identifiants sans libellé sont masqués dès 8 caractères alphanumériques dont au moins 5 chiffres (y
  compris reliés par `-`, `/` ou `.`) ; les plus courts ne le sont pas, et un long nombre sans devise peut
  être masqué à tort. Dates, heures, montants, articles de loi et numéros de téléphone sont épargnés.
- La zone « Collez le texte » et la liste « Ce qui a été masqué » affichent les valeurs d'origine, à l'écran
  seulement ; seul le « texte réellement analysé » est masqué et transmis à l'explication.

**Dates et rappel**

- Années sur 4 ou 2 chiffres. Un délai relatif (« sous 30 jours ») est calculé depuis la date du courrier si
  elle est identifiable ; sinon aucune date n'est proposée et une étape « Vérifiez la date de réception »
  est ajoutée. Les jours fériés sont ignorés pour les jours ouvrés.
- Le **rappel .ics (9 h)** est vérifié par ical.js ; il n'a **pas** été importé dans Google, Apple ou Outlook.

**Historique**

- Local (localStorage), 100 entrées au maximum, sans synchronisation entre appareils ; la case doit être
  cochée avant l'analyse. Il est dédoublonné : deux courriers différents avec le même résumé, la même date
  et le même montant fusionnent aussi.

**Produit et projet**

- **Pas d'IA** : l'explication vient de règles par mots-clés (catégorie, expéditeur ou demande parfois
  faux ; texte non reconnu = catégorie « autre », confiance basse). Décision humaine en attente.
- **Mentions légales** : éditeur, directeur de publication, hébergeur et contact RGPD sont
  `[À COMPLÉTER]`. Décision humaine en attente.
- **Non déployé publiquement** : l'application ne tourne qu'en local ou en CI.
- **« Effacer tout » sans confirmation** : il agit immédiatement (il ne touche pas à l'historique).

**Design et accessibilité**

- Axe (wcag2a, wcag2aa, wcag21aa) : zéro violation sur accueil, résultat, modèle de réponse et page légale,
  en thèmes nuit et aube, sur Chromium, Firefox et WebKit. Les contrastes du texte posé sur des dégradés
  (aurore du hero, tuiles teintées) ne sont pas mesurables par axe : ils ont été vérifiés à la main sur les
  captures. Le contrôle de la page entière après un résultat n'est pas fait sous Firefox (axe y fait planter
  l'onglet de test, cause non élucidée).
- Pas de test avec un lecteur d'écran réel (NVDA, VoiceOver) ni sur de vrais appareils mobiles ; les
  captures mobiles sont émulées (Chromium, iPhone 13).
- L'illustration du hero et les révélations au scroll sont désactivées sous `prefers-reduced-motion`
  (état final statique) ; les View Transitions n'existent que sur les navigateurs qui les gèrent.
- **Vidéo** : la vidéo ne porte aucune légende ni voix ; elle ne montre que le parcours bureau.
