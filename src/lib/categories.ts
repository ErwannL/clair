import type { Categorie } from './explain/types'

export const CATEGORY_ORDER: Categorie[] = ['caf', 'impots', 'urssaf', 'assurance', 'bail', 'amende', 'autre']

export const CATEGORY_LABELS: Record<Categorie, string> = {
  caf: 'CAF',
  impots: 'Impôts',
  urssaf: 'URSSAF',
  assurance: 'Assurance',
  bail: 'Bail',
  amende: 'Amende',
  autre: 'Autre',
}

/** Couleurs des badges : texte foncé sur fond clair, contraste >= 4,5:1 (AA), vérifié par test. */
export const CATEGORY_COLORS: Record<Categorie, { fg: string; bg: string }> = {
  caf: { fg: '#1e3a8a', bg: '#dbeafe' },
  impots: { fg: '#78350f', bg: '#fef3c7' },
  urssaf: { fg: '#14532d', bg: '#dcfce7' },
  assurance: { fg: '#581c87', bg: '#f3e8ff' },
  bail: { fg: '#7c2d12', bg: '#ffedd5' },
  amende: { fg: '#7f1d1d', bg: '#fee2e2' },
  autre: { fg: '#1f2937', bg: '#e5e7eb' },
}

export function isCategorie(value: unknown): value is Categorie {
  return typeof value === 'string' && (CATEGORY_ORDER as string[]).includes(value)
}
