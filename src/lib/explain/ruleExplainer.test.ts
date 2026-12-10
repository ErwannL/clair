import { describe, expect, it } from 'vitest'
import { FIXTURES } from '../../fixtures'
import { redact } from '../redact'
import { explainRules, ruleExplainer } from './ruleExplainer'
import { findAmount, findDeadline } from './dates'

describe('ruleExplainer sur les fixtures fictives', () => {
  for (const f of FIXTURES) {
    it(`${f.id} : catégorie, date limite et montant`, async () => {
      const masked = redact(f.texte).text
      const e = await ruleExplainer.explain(masked)
      expect(e.categorie).toBe(f.categorie)
      expect(e.dateLimite?.iso).toBe(f.dateLimiteIso)
      expect(e.dateLimite?.source).toBeTruthy()
      expect(e.montant?.valeur ?? null).toBe(f.montant)
      expect(e.etapes.length).toBeGreaterThan(2)
      expect(e.consequences).toMatch(/pourr|serait/i)
      expect(e.confiance).not.toBe('basse')
    })
  }
})

describe('ruleExplainer', () => {
  it('texte non reconnu : catégorie autre, confiance basse, conseil de contacter', () => {
    const e = explainRules('Bonjour, voici un message sans rapport.')
    expect(e.categorie).toBe('autre')
    expect(e.confiance).toBe('basse')
    expect(e.dateLimite).toBeNull()
    expect(e.montant).toBeNull()
    expect(e.etapes.join(' ')).toMatch(/Contactez l’organisme/)
  })

  it('ne renvoie pas de données masquées dans le résultat', () => {
    const e = explainRules(redact(FIXTURES[1]?.texte ?? '').text)
    expect(JSON.stringify(e)).not.toContain('00 00 000 000 000')
  })
})

describe('dates', () => {
  it('« avant le » en toutes lettres', () => {
    expect(findDeadline('Merci de répondre avant le 15 janvier 2027.')?.iso).toBe('2027-01-15')
  })
  it('« au plus tard le » au format numérique', () => {
    expect(findDeadline('Réglez au plus tard le 03/02/2027.')?.iso).toBe('2027-02-03')
  })
  it('1er du mois', () => {
    expect(findDeadline('avant le 1er mars 2027')?.iso).toBe('2027-03-01')
  })
  it('délai relatif en jours à la date du courrier', () => {
    expect(findDeadline('Paris, le 10 décembre 2026\nPayez dans un délai de 30 jours.')?.iso).toBe('2027-01-09')
  })
  it('délai relatif en mois', () => {
    expect(findDeadline('Fait le 31/01/2027. Répondez dans un délai de 1 mois.')?.iso).toBe('2027-02-28')
  })
  it('délai relatif sans date de courrier : null', () => {
    expect(findDeadline('Payez dans un délai de 30 jours.')).toBeNull()
  })
  it('date impossible ignorée', () => {
    expect(findDeadline('avant le 31/02/2027')).toBeNull()
  })
  it('pas de date limite sans indice', () => {
    expect(findDeadline('Courrier du 10 décembre 2026.')).toBeNull()
  })
})

describe('montants', () => {
  it('format français avec milliers et virgule', () => {
    expect(findAmount('Total 1 234,56 €')).toEqual({ valeur: 1234.56, texte: '1 234,56 €' })
  })
  it('euros en toutes lettres', () => {
    expect(findAmount('Somme de 68 euros')?.valeur).toBe(68)
  })
  it('préfère le montant précédé d’un indice', () => {
    expect(findAmount('Prime de 10 €. Montant à payer : 50,00 €')?.valeur).toBe(50)
  })
  it('aucun montant', () => {
    expect(findAmount('Rien ici')).toBeNull()
  })
})
