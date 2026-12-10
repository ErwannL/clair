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
