import type { Categorie, Explanation } from '../explain/types'

export type ResponseType = 'pieces' | 'delai' | 'contestation' | 'explications' | 'exoneration' | 'bail'

export const RESPONSE_LABELS: Record<ResponseType, string> = {
  pieces: 'Envoi de pièces',
  delai: 'Demande de délai de paiement',
  contestation: 'Contestation / réclamation',
  explications: 'Demande d’explications',
  exoneration: 'Requête en exonération / contestation d’amende',
  bail: 'Réponse au propriétaire',
}

const COMMUNS: ResponseType[] = ['pieces', 'delai', 'contestation', 'explications']

export function availableTypes(categorie: Categorie): ResponseType[] {
  if (categorie === 'amende') return ['exoneration', 'delai', 'explications']
  if (categorie === 'bail') return ['bail', 'pieces', 'delai', 'contestation', 'explications']
  return COMMUNS
}

const DESTINATAIRES: Record<Categorie, string> = {
  caf: 'Caisse d’allocations familiales (CAF)',
  impots: 'Service des impôts',
  urssaf: 'URSSAF',
  assurance: 'Compagnie d’assurance',
  bail: 'Propriétaire ou agence de gestion',
  amende: 'Officier du ministère public (adresse indiquée sur l’avis)',
  autre: 'Organisme expéditeur du courrier',
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/

export function formatLongDate(d: Date): string {
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
}

function formatIso(iso: string): string | null {
  const m = ISO.exec(iso)
  if (!m) return null
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  })
}

function formatMontant(valeur: number): string {
  const s = valeur.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  return `${s.replace(/[\u00a0\u202f]/g, ' ')} euros`
}

const REF = '[Référence du dossier]'

function corps(type: ResponseType, rappel: string, montant: string | null, date: string | null): string[] {
  switch (type) {
    case 'pieces':
      return [
        `Faisant suite à votre courrier${rappel}, je vous transmets ci-joint les pièces demandées :`,
        '- [Pièce 1 : à compléter]\n- [Pièce 2 : à compléter]\n- [Pièce 3 : à compléter]',
        'Je vous remercie de bien vouloir en accuser réception et de me confirmer que mon dossier est désormais complet.',
      ]
    case 'delai':
      return [
        `Je fais suite à votre courrier${rappel}${montant ? `, qui mentionne une somme de ${montant}` : ''}.`,
        `Je rencontre actuellement des difficultés qui ne me permettent pas de régler cette somme${date ? ` avant le ${date}` : ' dans le délai indiqué'}. Je sollicite donc un délai de paiement ou un échelonnement, selon les modalités suivantes : [Votre proposition : montant et durée].`,
        '[Expliquez brièvement votre situation et joignez vos justificatifs.]',
        'Je reste disponible pour toute information complémentaire et vous remercie de l’attention portée à ma demande.',
      ]
    case 'contestation':
      return [
        `J’ai bien reçu votre courrier${rappel}${montant ? `, relatif à une somme de ${montant}` : ''}. Je conteste la décision ou la somme réclamée pour les motifs suivants :`,
        '[Exposez vos motifs de manière factuelle et précise.]',
        'Je joins à ce courrier les pièces à l’appui de ma contestation : [Liste des pièces].',
        'Je vous demande de bien vouloir réexaminer ma situation et de me répondre par écrit.',
      ]
    case 'explications':
      return [
        `J’ai bien reçu votre courrier${rappel}. Certains points ne me paraissent pas clairs.`,
        'Pourriez-vous m’indiquer par écrit :\n- [Votre question 1]\n- [Votre question 2]',
        'Je vous remercie par avance de votre réponse.',
      ]
    case 'exoneration':
      return [
        `J’ai reçu l’avis d’amende${rappel}${montant ? `, d’un montant de ${montant}` : ''}. Je formule une requête en exonération ou une contestation${date ? ` dans le délai mentionné (${date})` : ' dans le délai indiqué sur l’avis'}, pour les motifs suivants :`,
        '[Exposez vos motifs : par exemple véhicule vendu, vol, usurpation de plaque, erreur d’identification, etc.]',
        'Je joins à ce courrier les justificatifs correspondants : [Liste des pièces].',
        'Je vous prie de bien vouloir examiner ma requête et d’en accuser réception.',
      ]
    case 'bail':
      return [
        `J’ai bien reçu votre courrier${rappel} relatif au logement que j’occupe au [Adresse du logement].`,
        'Je vous apporte les précisions suivantes :',
        '[Votre réponse : points d’accord, de désaccord, éléments demandés.]',
        'Je reste à votre disposition pour en discuter et vous remercie de votre compréhension.',
      ]
  }
}

/**
 * Génère un modèle de lettre. N'utilise QUE la catégorie, la date limite (ISO) et la valeur du montant.
 * Aucune donnée personnelle du courrier n'est réinjectée : les champs sensibles restent à remplir.
 */
export function generateResponse(explanation: Explanation, type: ResponseType, now: Date = new Date()): string {
  const date = explanation.dateLimite ? formatIso(explanation.dateLimite.iso) : null
  const montant = explanation.montant ? formatMontant(explanation.montant.valeur) : null
  const rappel = ` (référence : ${REF}${date ? `, date limite mentionnée : ${date}` : ''})`
  const objet = `${RESPONSE_LABELS[type]} – dossier ${REF}`
  const lignes = [
    '[Votre nom]',
    '[Votre adresse]',
    '[Votre code postal et ville]',
    '[Votre téléphone ou email]',
    '',
    DESTINATAIRES[explanation.categorie],
    '[Adresse du destinataire]',
    '',
    `[Ville], le ${formatLongDate(now)}`,
    '',
    `Objet : ${objet}`,
    `Référence : ${REF}`,
    '',
    'Madame, Monsieur,',
    '',
    corps(type, rappel, montant, date).join('\n\n'),
    '',
    'Je vous prie d’agréer, Madame, Monsieur, l’expression de mes salutations distinguées.',
    '',
    '[Votre nom]',
    '[Votre signature]',
  ]
  return lignes.join('\n')
}
