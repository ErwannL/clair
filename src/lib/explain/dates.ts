import type { DateLimite, Montant } from './types'

const MONTHS: Record<string, number> = {
  janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6, juillet: 7,
  aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12,
}

/** Minuscules sans accents, en gardant exactement la même longueur (indices alignés). */
export function fold(text: string): string {
  return text
    .toLowerCase()
    .replace(/[àâä]/g, 'a')
    .replace(/[éèêë]/g, 'e')
    .replace(/[îï]/g, 'i')
    .replace(/[ôö]/g, 'o')
    .replace(/[ùûü]/g, 'u')
    .replace(/ç/g, 'c')
    .replace(/[’‘`]/g, "'")
    .replace(/[\u00a0\u202f]/g, ' ')
}

function toIso(y: number, m: number, d: number): string | null {
  const date = new Date(Date.UTC(y, m - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null
  return date.toISOString().slice(0, 10)
}

export interface FoundDate {
  iso: string
  start: number
  end: number
}

const DATE_RE = new RegExp(
  `(?<!\\d)(?:(\\d{1,2})/(\\d{1,2})/(\\d{4})|(\\d{1,2})(?:er)? (${Object.keys(MONTHS).join('|')}) (\\d{4}))(?!\\d)`,
  'g',
)

export function findDates(folded: string): FoundDate[] {
  const out: FoundDate[] = []
  for (const m of folded.matchAll(DATE_RE)) {
    const start = m.index ?? 0
    const iso = m[1]
      ? toIso(Number(m[3]), Number(m[2]), Number(m[1]))
      : toIso(Number(m[6]), MONTHS[m[5] ?? ''] ?? 0, Number(m[4]))
    if (iso) out.push({ iso, start, end: start + m[0].length })
  }
  return out
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

function addMonths(iso: string, months: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  const day = d.getUTCDate()
  d.setUTCDate(1)
  d.setUTCMonth(d.getUTCMonth() + months)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()
  d.setUTCDate(Math.min(day, last))
  return d.toISOString().slice(0, 10)
}

const DEADLINE_CUES =
  /(avant le|avant la date du|au plus tard le|au plus tard avant le|jusqu'au|date limite[^\d\n]{0,30}|date d'echeance[^\d\n]{0,30}|echeance[^\d\n]{0,20}|d'ici le|payable le|a regler le|a payer le|au plus tard) *:? *$/

/** Date du courrier : « Fait à …, le … » ou première date des 400 premiers caractères. */
function letterDate(folded: string, dates: FoundDate[]): string | null {
  for (const d of dates) {
    if (d.start > 400) break
    const before = folded.slice(Math.max(0, d.start - 40), d.start)
    if (!DEADLINE_CUES.test(before)) return d.iso
  }
  return null
}

/** Extrait autour d'une date, coupé sur une limite de phrase ou de mot (« … » si tronqué). */
function excerpt(original: string, start: number, end: number): string {
  const lo = Math.max(0, start - 60)
  const window = original.slice(lo, start)
  const boundary = Math.max(window.lastIndexOf('. '), window.lastIndexOf('\n'), window.lastIndexOf('! '), window.lastIndexOf('? '))
  let from = start - 30 > lo ? start - 30 : lo
  let truncated = from > 0
  if (boundary >= 0) {
    from = lo + boundary + 1
    truncated = false
  } else if (from > 0 && /\S/.test(original[from - 1] ?? ' ') && /\S/.test(original[from] ?? ' ')) {
    // on est au milieu d'un mot : avancer jusqu'au mot suivant
    const next = original.slice(from, start).search(/\s/)
    from = next === -1 ? start : from + next
  }
  const text = original.slice(from, end).replace(/\s+/g, ' ').trim()
  return truncated ? `… ${text}` : text
}

export function findDeadline(original: string): DateLimite | null {
  const folded = fold(original)
  const dates = findDates(folded)

  for (const d of dates) {
    const before = folded.slice(Math.max(0, d.start - 60), d.start)
    if (DEADLINE_CUES.test(before)) {
      return { iso: d.iso, source: excerpt(original, d.start, d.end) }
    }
  }

  const rel = /(?:dans un delai de|dans un delai maximum de|sous|dans les|dans) (\d{1,3}) (jours?|mois)/.exec(folded)
  if (rel) {
    const base = letterDate(folded, dates)
    const n = Number(rel[1])
    if (base && n > 0) {
      const iso = rel[2]?.startsWith('mois') ? addMonths(base, n) : addDays(base, n)
      return { iso, source: `${original.slice(rel.index, rel.index + rel[0].length)} (à compter du courrier)` }
    }
  }
  return null
}

const AMOUNT_RE = /(?<![\d,.])(\d{1,3}(?:[ .]\d{3})+|\d+)(?:,(\d{1,2}))? ?(?:€|euros?)(?![a-z])/g
const AMOUNT_CUES = /(montant|somme|total|solde|reste|regler|payer|verser|rembourser|dette|indu|loyer|due?s?)[^\n]{0,40}$/

export function findAmount(original: string): Montant | null {
  const folded = fold(original)
  const found: Array<{ valeur: number; texte: string; cued: boolean }> = []
  for (const m of folded.matchAll(AMOUNT_RE)) {
    const start = m.index ?? 0
    const intPart = (m[1] ?? '0').replace(/[ .]/g, '')
    const valeur = Number(`${intPart}.${m[2] ?? '0'}`)
    const cued = AMOUNT_CUES.test(folded.slice(Math.max(0, start - 50), start))
    found.push({ valeur, texte: original.slice(start, start + m[0].length), cued })
  }
  const best = found.find((f) => f.cued) ?? found[0]
  return best ? { valeur: best.valeur, texte: best.texte } : null
}
