import type { Route } from '../lib/router'

const TODO = '[À COMPLÉTER]'

function Mentions() {
  return (
    <>
      <h1>Mentions légales</h1>
      <p className="hint">Informations en attente de validation par l’éditeur : aucun élément n’est inventé ici.</p>
      <h2>Éditeur du site</h2>
      <p>Nom ou raison sociale : {TODO}<br />Adresse : {TODO}<br />Contact : {TODO}</p>
      <h2>Directeur de la publication</h2>
      <p>{TODO}</p>
      <h2>Hébergeur</h2>
      <p>Nom : {TODO}<br />Adresse : {TODO}</p>
    </>
  )
}

function Confidentialite() {
  return (
    <>
      <h1>Politique de confidentialité</h1>
      <h2>Traitement dans votre navigateur</h2>
      <p>
        L’analyse de vos courriers se fait à 100 % dans votre navigateur. CLAIR n’envoie aucun document ni aucun
        texte à un serveur, et ne conserve aucun document : tout disparaît quand vous fermez ou rechargez la page,
        ou quand vous utilisez « Effacer tout ».
      </p>
      <h2>Reconnaissance de texte (OCR)</h2>
      <p>
        Pour lire une photo, le moteur d’OCR et son dictionnaire de langue sont téléchargés depuis un CDN public
        (jsDelivr). Seuls ces fichiers sont téléchargés ; votre image reste sur votre appareil.
      </p>
      <h2>Cookies et traceurs</h2>
      <p>CLAIR n’utilise ni cookies ni traceurs. Par défaut, rien n’est écrit dans le stockage de votre navigateur.</p>
      <h2>Vos droits (RGPD)</h2>
      <p>
        Vous disposez des droits d’accès, de rectification, d’effacement, d’opposition, de limitation et de
        portabilité. CLAIR ne conservant pas vos données, il n’y a rien à exporter ou à supprimer côté serveur.
        Contact : {TODO}. Vous pouvez aussi saisir la{' '}
        <a href="https://www.cnil.fr" target="_blank" rel="noopener noreferrer">CNIL</a>.
      </p>
    </>
  )
}

function Cgu() {
  return (
    <>
      <h1>Conditions générales d’utilisation</h1>
      <h2>Nature du service</h2>
      <p>
        CLAIR est un service d’information générale qui aide à comprendre des courriers administratifs. Il ne
        fournit pas de conseil juridique et ne remplace ni l’organisme concerné ni un professionnel (avocat, France
        Services, point-justice).
      </p>
      <h2>Absence de garantie</h2>
      <p>
        Les explications et modèles sont générés automatiquement et peuvent être incomplets ou inexacts. Aucune
        garantie d’exactitude ou d’exhaustivité n’est donnée.
      </p>
      <h2>Responsabilité de l’utilisateur</h2>
      <p>
        Vous restez responsable de la vérification des informations, du respect des délais, du contenu et de l’envoi
        de vos courriers, ainsi que de l’usage que vous faites du service.
      </p>
    </>
  )
}

export function LegalPage({ route }: { route: Exclude<Route, '/'> }) {
  return (
    <main className="container legal" id="contenu">
      <p><a href="#/">← Retour à l’accueil</a></p>
      {route === '/mentions-legales' && <Mentions />}
      {route === '/confidentialite' && <Confidentialite />}
      {route === '/cgu' && <Cgu />}
    </main>
  )
}
