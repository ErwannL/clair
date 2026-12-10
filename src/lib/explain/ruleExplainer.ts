import { AUTRE, KNOWLEDGE } from './knowledge'
import { findAmount, findDeadline, fold } from './dates'
import type { Categorie, Confiance, Explainer, Explanation } from './types'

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
  const dateLimite = findDeadline(maskedText)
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
      etapes: [...AUTRE.etapes],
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
    etapes: [...k.etapes],
    confiance: confidence(score, lead),
  }
}

/** Explication locale à base de règles : aucun appel réseau. */
export const ruleExplainer: Explainer = {
  explain: (maskedText) => Promise.resolve(explainRules(maskedText)),
}
