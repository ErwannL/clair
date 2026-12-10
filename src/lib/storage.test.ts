import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  HISTORY_KEY, clearHistory, countByCategory, deleteEntry, entryFromExplanation, loadHistory, saveIfConsented,
  sortByDeadline, type HistoryEntry, type StorageBackend,
} from './storage'
import { explainRules } from './explain'
import { redact } from './redact'
import { FIXTURES } from '../fixtures'

function memory(): StorageBackend & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (k) => data.get(k) ?? null,
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  }
}

function entry(over: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    id: 'a', analyseLe: '2026-12-10', categorie: 'caf', expediteur: 'CAF', resume: 'r',
    dateLimite: '2027-01-15', montant: null, etapes: ['e1'], ...over,
  }
}

const NOW = new Date(2026, 11, 10)

beforeEach(() => localStorage.clear())

describe('saveIfConsented', () => {
  it('ne fait rien sans consentement', () => {
    const b = memory()
    const spy = vi.spyOn(b, 'setItem')
    expect(saveIfConsented(false, entry(), b)).toBe(false)
    expect(spy).not.toHaveBeenCalled()
    saveIfConsented(false, entry())
    expect(localStorage.length).toBe(0)
  })

  it('enregistre avec consentement sous la clé versionnée', () => {
    const b = memory()
    expect(saveIfConsented(true, entry(), b)).toBe(true)
    expect([...b.data.keys()]).toEqual([HISTORY_KEY])
    expect(HISTORY_KEY).toBe('clair.historique.v1')
    expect(loadHistory(b)).toHaveLength(1)
  })

  it('aucun texte de courrier ni finding n’est persisté : seules les clés autorisées', () => {
    const fx = FIXTURES[0]!
    const { text, findings } = redact(fx.texte)
    const e = entryFromExplanation(explainRules(text), NOW)
    // Tentative de fuite : champs supplémentaires injectés.
    const polluted = { ...e, maskedText: text, texte: fx.texte, findings } as unknown as HistoryEntry
    const b = memory()
    saveIfConsented(true, polluted, b)
    const raw = b.data.get(HISTORY_KEY) ?? ''
    const stored = JSON.parse(raw) as Array<Record<string, unknown>>
    expect(Object.keys(stored[0]!).sort()).toEqual(
      ['analyseLe', 'categorie', 'dateLimite', 'etapes', 'expediteur', 'id', 'montant', 'resume'],
    )
    for (const p of fx.personal) expect(raw).not.toContain(p)
    expect(raw).not.toContain(text.slice(0, 60))
    expect(raw).not.toContain('MASQUÉ')
    expect(raw).not.toContain('findings')
  })

  it('entryFromExplanation reprend l’expéditeur générique et la date ISO', () => {
    const fx = FIXTURES[0]!
    const e = entryFromExplanation(explainRules(redact(fx.texte).text), NOW)
    expect(e.analyseLe).toBe('2026-12-10')
    expect(e.dateLimite).toBe(fx.dateLimiteIso)
    expect(e.categorie).toBe(fx.categorie)
  })

  it('stockage indisponible ou plein : renvoie faux sans lever', () => {
    const full: StorageBackend = { getItem: () => null, setItem: () => { throw new Error('quota') }, removeItem: () => undefined }
    expect(saveIfConsented(true, entry(), full)).toBe(false)
  })
})

describe('lecture, suppression, tri', () => {
  it('ignore les données corrompues ou invalides et élimine les champs inconnus', () => {
    const b = memory()
    b.setItem(HISTORY_KEY, '{pas du json')
    expect(loadHistory(b)).toEqual([])
    b.setItem(HISTORY_KEY, JSON.stringify([entry(), { id: 1 }, { ...entry({ id: 'z' }), texte: 'secret' }]))
    const loaded = loadHistory(b)
    expect(loaded.map((x) => x.id)).toEqual(['a', 'z'])
    expect(JSON.stringify(loaded)).not.toContain('secret')
  })

  it('deleteEntry et clearHistory', () => {
    const b = memory()
    saveIfConsented(true, entry({ id: '1' }), b)
    saveIfConsented(true, entry({ id: '2' }), b)
    expect(deleteEntry('1', b).map((x) => x.id)).toEqual(['2'])
    deleteEntry('2', b)
    expect(b.data.has(HISTORY_KEY)).toBe(false)
    saveIfConsented(true, entry({ id: '3' }), b)
    clearHistory(b)
    expect(b.data.size).toBe(0)
  })

  it('tri par date limite la plus proche, sans date en dernier', () => {
    const sorted = sortByDeadline([
      entry({ id: 'sans', dateLimite: null }),
      entry({ id: 'tard', dateLimite: '2027-03-01' }),
      entry({ id: 'tot', dateLimite: '2027-01-02' }),
    ])
    expect(sorted.map((x) => x.id)).toEqual(['tot', 'tard', 'sans'])
  })

  it('compteurs par catégorie', () => {
    const c = countByCategory([entry(), entry({ id: 'b' }), entry({ id: 'c', categorie: 'bail' })])
    expect(c.caf).toBe(2)
    expect(c.bail).toBe(1)
    expect(c.autre).toBe(0)
  })
})

describe('dédoublonnage', () => {
  it('une analyse identique remplace l’ancienne et met à jour analyseLe', () => {
    const b = memory()
    saveIfConsented(true, entry({ id: 'old', analyseLe: '2026-12-01', etapes: ['ancienne'] }), b)
    saveIfConsented(true, entry({ id: 'new', analyseLe: '2026-12-10', etapes: ['nouvelle'] }), b)
    const all = loadHistory(b)
    expect(all).toHaveLength(1)
    expect(all[0]).toMatchObject({ id: 'new', analyseLe: '2026-12-10', etapes: ['nouvelle'] })
  })

  it('l’entrée remplaçante passe en tête', () => {
    const b = memory()
    saveIfConsented(true, entry({ id: 'a', resume: 'A' }), b)
    saveIfConsented(true, entry({ id: 'b', resume: 'B' }), b)
    saveIfConsented(true, entry({ id: 'a2', resume: 'A', analyseLe: '2026-12-11' }), b)
    expect(loadHistory(b).map((x) => x.id)).toEqual(['a2', 'b'])
  })

  it('une différence de catégorie, de date limite, de montant ou de résumé ajoute une entrée', () => {
    const b = memory()
    saveIfConsented(true, entry({ id: '1' }), b)
    saveIfConsented(true, entry({ id: '2', categorie: 'bail' }), b)
    saveIfConsented(true, entry({ id: '3', dateLimite: '2027-02-01' }), b)
    saveIfConsented(true, entry({ id: '4', montant: 90 }), b)
    saveIfConsented(true, entry({ id: '5', resume: 'autre résumé' }), b)
    expect(loadHistory(b)).toHaveLength(5)
  })

  it('le même courrier analysé deux fois ne crée qu’une entrée (via entryFromExplanation)', () => {
    const b = memory()
    const e = explainRules(redact(FIXTURES[1]!.texte).text)
    saveIfConsented(true, entryFromExplanation(e, new Date(2026, 11, 1)), b)
    saveIfConsented(true, entryFromExplanation(e, new Date(2026, 11, 10)), b)
    const all = loadHistory(b)
    expect(all).toHaveLength(1)
    expect(all[0]?.analyseLe).toBe('2026-12-10')
  })

  it('clearHistory vide tout, même sans stockage disponible', () => {
    const b = memory()
    saveIfConsented(true, entry({ id: '1' }), b)
    clearHistory(b)
    expect(loadHistory(b)).toEqual([])
    expect(() => clearHistory(undefined)).not.toThrow()
  })
})
