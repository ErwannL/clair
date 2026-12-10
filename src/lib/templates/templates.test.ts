import { describe, expect, it } from 'vitest'
import { availableTypes, generateResponse } from '.'
import type { Categorie, Explanation } from '../explain'
import { ruleExplainer } from '../explain'
import { redact } from '../redact'
import { FIXTURES } from '../../fixtures'

const NOW = new Date(2026, 11, 10)
const CATS: Categorie[] = ['caf', 'impots', 'urssaf', 'assurance', 'bail', 'amende', 'autre']

function expl(categorie: Categorie): Explanation {
  return {
    categorie, expediteur: 'X', resume: 'r', demande: 'd', consequences: 'c', etapes: [], confiance: 'haute',
    dateLimite: { iso: '2027-01-15', source: 'avant le 15 janvier 2027' },
    montant: { valeur: 1234.5, texte: '1 234,50 €' },
  }
}

describe('templates', () => {
  for (const cat of CATS) {
    for (const type of availableTypes(cat)) {
      it(`${cat} / ${type} : lettre formelle avec champs balisés`, () => {
        const t = generateResponse(expl(cat), type, NOW)
        for (const f of ['[Votre nom]', '[Votre adresse]', '[Référence du dossier]']) expect(t).toContain(f)
        expect(t).toContain('10 décembre 2026')
        expect(t).toContain('Objet :')
        expect(t).toContain('15 janvier 2027')
        expect(t).toContain('salutations distinguées')
      })
    }
  }

  it('types pertinents par catégorie', () => {
    expect(availableTypes('amende')).toContain('exoneration')
    expect(availableTypes('amende')).not.toContain('bail')
    expect(availableTypes('bail')).toContain('bail')
    expect(availableTypes('caf')).toEqual(['pieces', 'delai', 'contestation', 'explications'])
  })

  it('rappelle le montant et sans date ni montant reste valide', () => {
    expect(generateResponse(expl('caf'), 'delai', NOW)).toContain('1 234,50 euros')
    const e = { ...expl('caf'), dateLimite: null, montant: null }
    const t = generateResponse(e, 'delai', NOW)
    expect(t).not.toContain('undefined')
    expect(t).not.toContain('null')
  })

  it('ne réinjecte aucune donnée issue du courrier (texte, IBAN, nom, adresse)', async () => {
    for (const f of FIXTURES) {
      const { text } = redact(f.texte)
      const e = await ruleExplainer.explain(text)
      for (const type of availableTypes(e.categorie)) {
        const t = generateResponse(e, type, NOW)
        expect(t).not.toContain('Camille')
        expect(t).not.toContain('Exemple')
        expect(t).not.toContain('MASQU')
        expect(t).not.toContain(e.dateLimite?.source ?? '\u0000')
        expect(t).toContain('[Votre nom]')
      }
    }
  })
})
