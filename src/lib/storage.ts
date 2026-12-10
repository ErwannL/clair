/**
 * Stockage local opt-in. Par défaut, CLAIR ne conserve RIEN (ni localStorage, ni IndexedDB).
 * Le stockage effectif de l'historique sera implémenté plus tard (P1).
 */
export interface HistoryItem {
  savedAt: string
  categorie: string
  resume: string
}

export interface StorageBackend {
  setItem(key: string, value: string): void
}

export const HISTORY_KEY = 'clair.historique'

/** Ne fait rien si `consent` est faux. Renvoie vrai si l'élément a été enregistré. */
export function saveIfConsented(consent: boolean, item: HistoryItem, backend?: StorageBackend): boolean {
  if (!consent) return false
  const target = backend ?? (typeof localStorage === 'undefined' ? undefined : localStorage)
  if (!target) return false
  target.setItem(`${HISTORY_KEY}.${item.savedAt}`, JSON.stringify(item))
  return true
}
