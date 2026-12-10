import { AUTRE, KNOWLEDGE } from './knowledge'
import { findAmount, findDeadlineInfo, fold } from './dates'
import type { Categorie, Confiance, Explainer, Explanation } from './types'

export const RECEPTION_STEP = 'Vérifiez la date de réception : le délai court souvent à partir de celle-ci.'

type Known = Exclude<Categorie, 'autre'>

export function classify(maskedText: string): { categorie: Categorie; score: number; lead: number } {
  const folded = fold(maskedText)
  const scores = (Object.keys(KNOWLEDGE) as Known[]).map((cat) => {
    let score = 0
    for (const [re, weight] of KNOWLEDGE[cat].keywords) if (re.test(folded)) score += weight
    return { cat, score }
  })
  scores.sort((a, b) => b.score - a.score)
  const top = scores[0]
  const second = scores[1]
  if (!top || top.score === 0) return { categorie: 'autre', score: 0, lead: 0 }
  return { categorie: top.cat, score: top.score, lead: top.score - (second?.score ?? 0) }
}

function confidence(score: number, lead: number): Confiance {
  if (score >= 4 && lead >= 2) return 'haute'
  if (score >= 2 && lead >= 1) return 'moyenne'
  return 'basse'
}

export function explainRules(maskedText: string): Explanation {
  const { categorie, score, lead } = classify(maskedText)
  const { deadline: dateLimite, needsReceptionDate } = findDeadlineInfo(maskedText)
  const verifierReception = needsReceptionDate ? [RECEPTION_STEP] : []
  const montant = findAmount(maskedText)

  if (categorie === 'autre') {
    return {
      categorie,
      expediteur: AUTRE.expediteur,
      resume: AUTRE.resume,
      demande: AUTRE.demande,
      dateLimite,
      montant,
      consequences: AUTRE.consequences,
      etapes: [...verifierReception, ...AUTRE.etapes],
      confiance: 'basse',
    }
  }

  const k = KNOWLEDGE[categorie]
  const montantPhrase = montant ? ` Un montant de ${montant.texte} est mentionné.` : ''
  return {
    categorie,
    expediteur: k.expediteur,
    resume: k.resume + montantPhrase,
    demande: k.demande,
    dateLimite,
    montant,
    consequences: k.consequences,
    etapes: [...verifierReception, ...k.etapes],
    confiance: confidence(score, lead),
  }
}

/** Explication locale à base de règles : aucun appel réseau. */
export const ruleExplainer: Explainer = {
  explain: (maskedText) => Promise.resolve(explainRules(maskedText)),
}
