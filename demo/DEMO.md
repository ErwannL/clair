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

Limites connues du produit :

- **Pas d'IA** : l'explication vient d'un analyseur à règles par mots-clés. Il peut se tromper
  (catégorie, expéditeur, demande) ; un texte non reconnu donne la catégorie « autre » avec une
  confiance basse.
- **OCR non testé en e2e** : tesseract.js télécharge son moteur et la langue `fra` depuis un CDN
  au premier usage (réseau requis, premier import lent). Aucun test e2e ne couvre une vraie
  photo.
- **PDF scannés** (sans couche texte) non OCRisés : un message d'erreur est affiché.
- **Dates relatives limitées** : seuls les formats de date français explicites sont reconnus.
- **Historique local limité** : stocké dans le navigateur (localStorage) uniquement, sans
  synchronisation entre appareils ; la case doit être cochée avant l'analyse ; 100 entrées au maximum ;
  il disparaît si l'on vide les données du site.
- **Rappel .ics** : un événement journée entière avec alarmes à 3 jours et 1 jour ; non testé
  dans les vrais clients agenda (Google, Apple, Outlook), seulement sur le format du fichier.
- **Mentions légales** : éditeur, directeur de publication, hébergeur et contact RGPD sont
  `[À COMPLÉTER]` (décision humaine).
- **Non déployé publiquement** : l'application ne tourne qu'en local ou en CI.
- **« Effacer tout » sans confirmation** : il agit immédiatement (il ne touche pas à l'historique).

Constatations à la lecture des captures :

- **Masquage heuristique** : les noms de personnes sont détectés après une civilité ou sur une ligne
  « Prénom NOM » seule ; un nom écrit autrement (au milieu d'une phrase, sans civilité) n'est pas
  masqué. Les identifiants ne sont masqués que s'ils suivent un libellé connu (N° allocataire,
  contrat, dossier, SIRET…). Relire toujours le texte masqué.
- **Zone de saisie et liste des éléments masqués** : le texte collé dans la zone « Collez le texte »
  et la liste « Ce qui a été masqué » affichent les valeurs d'origine, à l'écran seulement ;
  seul le « texte réellement analysé » est masqué et transmis à l'explication.
- **Vidéo** : la vidéo ne porte aucune légende ni voix ; elle ne montre que le parcours bureau.

Corrigé dans cette version : refonte visuelle « L'aube sur le courrier » (thèmes nuit et aube, dialogues accessibles, toasts, audit axe automatisé sur 4 vues en 2 thèmes) ; masquage des exemples (code postal, ville, nom, identifiants, téléphone fictif), extraits de date coupés sur des mots entiers, résultat effacé après une erreur d'import, défilement vers le résultat (respecte `prefers-reduced-motion`), correcteur orthographique désactivé sur la lettre, horloge figée au 10/12/2026 pour des captures reproductibles.
