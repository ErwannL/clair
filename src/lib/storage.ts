/**
 * Historique local, strictement opt-in. Sans consentement, CLAIR ne conserve RIEN.
 *
 * Seuls les champs de `HistoryEntry` sont stockés : jamais le texte du courrier (brut ou masqué)
 * ni la liste des éléments masqués.
 */
import { isCategorie } from './categories'
import type { Categorie, Explanation } from './explain/types'

export interface HistoryEntry {
  id: string
  /** Date d'analyse, AAAA-MM-JJ. */
  analyseLe: string
  categorie: Categorie
  /** Expéditeur générique (celui de la catégorie), jamais un nom tiré du courrier. */
  expediteur: string
  resume: string
  /** Date limite AAAA-MM-JJ ou null. */
  dateLimite: string | null
  montant: number | null
  etapes: string[]
}

export interface StorageBackend {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export const HISTORY_KEY = 'clair.historique.v1'
export const MAX_ENTRIES = 100

const ISO = /^\d{4}-\d{2}-\d{2}$/

function defaultBackend(): StorageBackend | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined // stockage bloqué par le navigateur
  }
}

function localIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function newId(): string {
  return typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

/** Construit une entrée à partir d'une explication (champs autorisés uniquement). */
export function entryFromExplanation(e: Explanation, now: Date = new Date()): HistoryEntry {
  return {
    id: newId(),
    analyseLe: localIso(now),
    categorie: e.categorie,
    expediteur: e.expediteur,
    resume: e.resume,
    dateLimite: e.dateLimite?.iso ?? null,
    montant: e.montant?.valeur ?? null,
    etapes: [...e.etapes],
  }
}

/** Reconstruit une entrée en ne gardant QUE les champs autorisés ; null si invalide. */
function sanitize(raw: unknown): HistoryEntry | null {
  if (typeof raw !== 'object' || raw === null) return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || typeof r.analyseLe !== 'string' || !ISO.test(r.analyseLe)) return null
  if (!isCategorie(r.categorie) || typeof r.expediteur !== 'string' || typeof r.resume !== 'string') return null
  if (!Array.isArray(r.etapes) || !r.etapes.every((s) => typeof s === 'string')) return null
  const dateLimite = typeof r.dateLimite === 'string' && ISO.test(r.dateLimite) ? r.dateLimite : null
  const montant = typeof r.montant === 'number' && Number.isFinite(r.montant) ? r.montant : null
  return {
    id: r.id,
    analyseLe: r.analyseLe,
    categorie: r.categorie,
    expediteur: r.expediteur,
    resume: r.resume,
    dateLimite,
    montant,
    etapes: [...(r.etapes as string[])],
  }
}

export function loadHistory(backend: StorageBackend | undefined = defaultBackend()): HistoryEntry[] {
  if (!backend) return []
  try {
    const parsed: unknown = JSON.parse(backend.getItem(HISTORY_KEY) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.map(sanitize).filter((x): x is HistoryEntry => x !== null)
  } catch {
    return []
  }
}

function write(entries: HistoryEntry[], backend: StorageBackend): boolean {
  try {
    if (entries.length === 0) backend.removeItem(HISTORY_KEY)
    else backend.setItem(HISTORY_KEY, JSON.stringify(entries))
    return true
  } catch {
    return false // quota dépassé ou stockage refusé
  }
}

function isSameAnalysis(a: HistoryEntry, b: HistoryEntry): boolean {
  return a.categorie === b.categorie && a.dateLimite === b.dateLimite && a.montant === b.montant && a.resume === b.resume
}

/**
 * Ne fait rien si `consent` est faux. Une entrée de même catégorie, date limite, montant et résumé
 * qu'une entrée existante la remplace (l'entrée la plus récente, avec sa nouvelle date d'analyse,
 * passe en tête) au lieu de s'ajouter. Renvoie vrai si l'entrée a été enregistrée.
 */
export function saveIfConsented(consent: boolean, entry: HistoryEntry, backend: StorageBackend | undefined = defaultBackend()): boolean {
  if (!consent || !backend) return false
  const clean = sanitize(entry)
  if (!clean) return false
  // Dédoublonnage : une analyse identique (catégorie, date limite, montant, résumé) remplace l'ancienne.
  const others = loadHistory(backend).filter((x) => x.id !== clean.id && !isSameAnalysis(x, clean))
  const entries = [clean, ...others].slice(0, MAX_ENTRIES)
  return write(entries, backend)
}

export function deleteEntry(id: string, backend: StorageBackend | undefined = defaultBackend()): HistoryEntry[] {
  if (!backend) return []
  const entries = loadHistory(backend).filter((x) => x.id !== id)
  write(entries, backend)
  return entries
}

export function clearHistory(backend: StorageBackend | undefined = defaultBackend()): void {
  try {
    backend?.removeItem(HISTORY_KEY)
  } catch {
    /* rien à faire */
  }
}

/** Date limite la plus proche d'abord ; sans date limite en dernier ; puis analyse la plus récente. */
export function sortByDeadline(entries: HistoryEntry[]): HistoryEntry[] {
  return [...entries].sort((a, b) => {
    if (a.dateLimite && b.dateLimite && a.dateLimite !== b.dateLimite) return a.dateLimite < b.dateLimite ? -1 : 1
    if (a.dateLimite && !b.dateLimite) return -1
    if (!a.dateLimite && b.dateLimite) return 1
    return a.analyseLe < b.analyseLe ? 1 : a.analyseLe > b.analyseLe ? -1 : 0
  })
}

export function countByCategory(entries: HistoryEntry[]): Record<Categorie, number> {
  const counts: Record<Categorie, number> = { caf: 0, impots: 0, urssaf: 0, assurance: 0, bail: 0, amende: 0, autre: 0 }
  for (const e of entries) counts[e.categorie] += 1
  return counts
}
