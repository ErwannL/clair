import { describe, expect, it } from 'vitest'
import { VARIANTES } from '../../fixtures/variantes'
import { redact } from '../redact'
import { findAmount, findDeadline, findDeadlineInfo } from './dates'
import { RECEPTION_STEP, explainRules } from './ruleExplainer'

describe('variantes de courriers fictifs (table)', () => {
  it('couvre 2 courriers par catégorie', () => {
    const counts = new Map<string, number>()
    for (const v of VARIANTES) counts.set(v.categorie, (counts.get(v.categorie) ?? 0) + 1)
    expect([...counts.values()]).toEqual([2, 2, 2, 2, 2, 2])
    expect(VARIANTES).toHaveLength(12)
  })

  it.each(VARIANTES.map((v) => [v.id, v] as const))('%s : catégorie, date limite, montant', (_id, v) => {
    const masked = redact(v.texte).text
    for (const p of v.personal) expect(masked, p).not.toContain(p)
    const e = explainRules(masked)
    expect(e.categorie).toBe(v.categorie)
    expect(e.dateLimite?.iso ?? null).toBe(v.dateLimiteIso)
    expect(e.montant?.valeur ?? null).toBe(v.montant)
    expect(e.etapes.includes(RECEPTION_STEP)).toBe(v.verifierReception)
    if (v.verifierReception) expect(e.etapes[0]).toBe(RECEPTION_STEP)
    expect(e.confiance).not.toBe('basse')
  })

  it.each(VARIANTES.map((v) => [v.id, v] as const))('%s : même résultat sur le texte brut', (_id, v) => {
    expect(findDeadline(v.texte)?.iso ?? null).toBe(v.dateLimiteIso)
    expect(findAmount(v.texte)?.valeur ?? null).toBe(v.montant)
  })
})

describe('dates : formats et formulations', () => {
  const cases: Array<[string, string | null]> = [
    ['Répondez au plus tard le 3 mars 2027.', '2027-03-03'],
    ['Répondez avant le 03.03.2027.', '2027-03-03'],
    ['Répondez avant le 03-03-2027.', '2027-03-03'],
    ['Répondez avant le 2027-03-03.', '2027-03-03'],
    ['Répondez avant le 03/03/27.', '2027-03-03'],
    ['Répondez avant le 03.03.27.', '2027-03-03'],
    ['Paris, le 01/02/27\nRépondez sous 30 jours.', '2027-03-03'],
    ['Répondez avant le 31/02/27.', null],
    ['Répondez avant le 1er février 2027.', '2027-02-01'],
    ['RÉPONDEZ AVANT LE 1ER FÉVRIER 2027.', '2027-02-01'],
    ['Répondez avant le jeudi 4 mars 2027.', '2027-03-04'],
    ['Réponse attendue le 10 février 2027 au plus tard.', '2027-02-10'],
    ['Date limite : le 15 février 2027', '2027-02-15'],
    ["Vous avez jusqu'au 28 février 2027.", '2027-02-28'],
    ['Paris, le 1er février 2027\nRépondez dans un délai de 30 jours.', '2027-03-03'],
    ['Répondez sous 30 jours à compter de la date du présent courrier.\n\nFait à Lyon, le 1er février 2027', '2027-03-03'],
    ['Le 1er février 2027\nVous disposez de 2 semaines : sous 2 semaines.', '2027-02-15'],
    ['Courrier du 1er février 2027. Payez dans un délai de trente jours.', '2027-03-03'],
    ['Paris, le 1er février 2027\nRépondez dans un délai de 10 jours ouvrés.', '2027-02-15'],
    // jamais inventée
    ['Répondez sous 30 jours.', null],
    ['Répondez sous 30 jours à compter de la réception.\nParis, le 1er février 2027', null],
    ['Votre rendez-vous est le 3 mars 2027.\nRépondez sous 30 jours.', null],
    ['Courrier du 1er février 2027.', null],
    ['avant le 31/02/2027', null],
  ]
  it.each(cases)('%j', (texte, attendu) => {
    expect(findDeadline(texte)?.iso ?? null).toBe(attendu)
  })

  it('signale la date de réception à vérifier pour un délai sans point de départ', () => {
    expect(findDeadlineInfo('Répondez sous 30 jours.')).toEqual({ deadline: null, needsReceptionDate: true })
    expect(findDeadlineInfo('Rien de daté ici.')).toEqual({ deadline: null, needsReceptionDate: false })
  })

  it('ajoute l’étape de vérification de réception à l’explication', () => {
    const e = explainRules('URSSAF : payez vos cotisations sous 30 jours.')
    expect(e.dateLimite).toBeNull()
    expect(e.etapes[0]).toBe('Vérifiez la date de réception : le délai court souvent à partir de celle-ci.')
  })
})

describe('montants : formats', () => {
  const cases: Array<[string, number | null]> = [
    ['Total : 1.234,56 EUR', 1234.56],
    ['Total : 1 234,56 €', 1234.56],
    ['Total : 1 234,56 €', 1234.56],
    ['Vous devez 90 euros', 90],
    ['VOUS DEVEZ 90 EUROS', 90],
    ['Montant : 90,5 €', 90.5],
    ['Montant : EUR 90,00', 90],
    ['Montant : € 90', 90],
    ['Montant : 1234,56€', 1234.56],
    ['Majoration de 10 %', null],
    ['Un montant en europe', null],
  ]
  it.each(cases)('%j', (texte, attendu) => {
    expect(findAmount(texte)?.valeur ?? null).toBe(attendu)
  })
})
