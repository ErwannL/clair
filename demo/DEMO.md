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
tout », puis accueil et résultat sur mobile (iPhone 13, 390×844).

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
| Mobile : résultat<br>![](screenshots/19-mobile-resultat.png) | |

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
- **Historique et rappel .ics non implémentés** (P1).
- **Case de consentement non branchée** : « Garder cette analyse dans l'historique » ne
  déclenche aucun stockage réel.
- **Mentions légales** : éditeur, directeur de publication, hébergeur et contact RGPD sont
  `[À COMPLÉTER]` (décision humaine).
- **Non déployé publiquement** : l'application ne tourne qu'en local ou en CI.
- **Pas d'audit d'accessibilité automatisé** (axe ou autre) ; seuls des contrôles manuels ont été faits.
- **Pas de modale de confirmation** : « Effacer tout » agit immédiatement ; le changement de type
  de réponse utilise une confirmation native du navigateur.

Constatations à la lecture des captures :

- **Masquage incomplet sur les exemples** : seule la ligne de rue est masquée. Le code postal et
  la ville, le nom (« Camille Exemple »), le numéro d'allocataire et le téléphone « 00 00 00 00 00 »
  restent visibles dans le « texte analysé » (captures 05 et 19). Le README annonce pourtant le
  téléphone comme masqué : à vérifier (le format fictif est peut-être non reconnu).
- **Extraits de date tronqués** : « Extrait du courrier » commence au milieu d'un mot (« e : 135,00 € … »,
  « nvoyer ces documents … »).
- **Erreur d'import et résultat périmé** : après une erreur de fichier, le résultat précédent
  reste affiché sous le message (capture 13), ce qui peut prêter à confusion.
- **Pas de défilement automatique vers le résultat** : sur une page longue, le résultat apparaît
  sous le formulaire ; sur mobile la page fait environ 14 500 px de haut (capture 19).
- **Résultat dépendant de la date du jour** : « Il reste 36 jours » et la date de la lettre
  changent selon le jour d'exécution, donc les captures ne sont pas reproductibles à l'identique.
- **Correcteur orthographique** : le navigateur souligne les `[Champs]` à compléter dans la lettre
  (capture 11), ce qui fait désordre.
- **Vidéo** : la vidéo ne porte aucune légende ni voix ; elle ne montre que le parcours bureau.
