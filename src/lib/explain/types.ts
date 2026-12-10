export type Categorie = 'caf' | 'impots' | 'urssaf' | 'assurance' | 'bail' | 'amende' | 'autre'
export type Confiance = 'haute' | 'moyenne' | 'basse'

export interface DateLimite {
  /** Date au format ISO (AAAA-MM-JJ). */
  iso: string
  /** Extrait du courrier d'où la date est tirée. */
  source: string
}

export interface Montant {
  valeur: number
  /** Texte tel qu'il apparaît dans le courrier. */
  texte: string
}

export interface Explanation {
  categorie: Categorie
  expediteur: string
  resume: string
  demande: string
  dateLimite: DateLimite | null
  montant: Montant | null
  consequences: string
  etapes: string[]
  confiance: Confiance
}

export interface Explainer {
  /** Ne doit recevoir QUE du texte déjà masqué par `redact()`. */
  explain(maskedText: string): Promise<Explanation>
}
