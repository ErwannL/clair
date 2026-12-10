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

// Formats : 03/03/2027, 03.03.2027, 03-03-2027, 2027-03-03, « 3 mars 2027 », « 1er février 2027 ».
const DATE_RE = new RegExp(
  `(?<![\\d.,/-])(?:(\\d{1,2})([/.-])(\\d{1,2})\\2(\\d{4}|\\d{2})|(\\d{4})-(\\d{2})-(\\d{2})|(\\d{1,2})(?:er|ier)? +(${Object.keys(MONTHS).join('|')}) +(\\d{4}))(?![\\d]|[/-]\\d)`,
  'g',
)

export function findDates(folded: string): FoundDate[] {
  const out: FoundDate[] = []
  for (const m of folded.matchAll(DATE_RE)) {
    const start = m.index ?? 0
    let iso: string | null
    if (m[1]) iso = toIso(m[4]!.length === 2 ? 2000 + Number(m[4]) : Number(m[4]), Number(m[3]), Number(m[1]))
    else if (m[5]) iso = toIso(Number(m[5]), Number(m[6]), Number(m[7]))
    else iso = toIso(Number(m[10]), MONTHS[m[9] ?? ''] ?? 0, Number(m[8]))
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

const WEEKDAY = '(?:lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)'

/** Formules qui précèdent une date limite (texte sans accents ni casse). */
const DEADLINE_CUES = new RegExp(
  '(?:avant le|avant la date du|au plus tard(?: avant le| pour le| le)?|jusqu\'au|jusqu\'a la date du|' +
    'date limite[^\\d\\n]{0,40}|date d\'echeance[^\\d\\n]{0,40}|echeance[^\\d\\n]{0,25}|delai de rigueur[^\\d\\n]{0,25}|' +
    'd\'ici le|d\'ici au|payable le|payable avant le|a regler le|a payer le|a verser le|a retourner le|a transmettre avant le)' +
    ` *:? *(?:le )?(?:${WEEKDAY} )?$`,
)
/** Formules qui suivent une date limite (« le 10 février 2027 au plus tard »). */
const DEADLINE_AFTER = /^[ ,]*(?:inclus[ ,]*)?(?:au plus tard|dernier delai|dernier jour)/

/** Date du courrier : « Fait à …, le … », « Paris, le … » seul sur sa ligne, « courrier du … ». Jamais inventée. */
const SIGNED_BEFORE = new RegExp(
  `(?:fait|etabli|redige|signe|envoye|expedie|emis)(?: a [^,\\n]{1,50},?)? +(?:le|en date du) +(?:${WEEKDAY} )?$`,
)
const LETTER_REF_BEFORE =
  /(?:date du (?:present )?courrier|courrier du|lettre du|en date du|date d'envoi|date du present avis|date *:)[ :]*$/
const CITY = "\\p{Lu}[\\p{L}'’-]*(?: \\p{Lu}[\\p{L}'’-]*){0,3}"
const HEADER_LINE_PREFIX = new RegExp(`^[ \\t]*(?:${CITY}[ \\t]*,?[ \\t]*)?(?:[Ll]e[ \\t]+)?(?:${WEEKDAY}[ \\t]+)?$`, 'u')

function isDeadlineDate(folded: string, d: FoundDate): boolean {
  const before = folded.slice(Math.max(0, d.start - 60), d.start)
  return DEADLINE_CUES.test(before) || DEADLINE_AFTER.test(folded.slice(d.end, d.end + 40))
}

function letterDate(original: string, folded: string, dates: FoundDate[]): string | null {
  for (const d of dates) {
    if (isDeadlineDate(folded, d)) continue
    const lineStart = folded.lastIndexOf('\n', d.start - 1) + 1
    const nl = folded.indexOf('\n', d.end)
    const lineEnd = nl === -1 ? folded.length : nl
    const prefixF = folded.slice(lineStart, d.start)
    if (SIGNED_BEFORE.test(prefixF) || LETTER_REF_BEFORE.test(prefixF)) return d.iso
    const suffix = folded.slice(d.end, lineEnd).trim()
    if ((suffix === '' || suffix === '.') && HEADER_LINE_PREFIX.test(original.slice(lineStart, d.start))) return d.iso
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


export interface DeadlineInfo {
  deadline: DateLimite | null
  /** Vrai si le courrier donne un délai relatif (« sous 30 jours ») mais qu'aucune date de départ fiable n'est connue. */
  needsReceptionDate: boolean
}

const NUMBER_WORDS: Record<string, number> = {
  un: 1, une: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10,
  douze: 12, quinze: 15, vingt: 20, trente: 30, quarante: 40, 'quarante-cinq': 45, soixante: 60,
  'quatre-vingt-dix': 90,
}
const NUMBER_WORD_ALT = Object.keys(NUMBER_WORDS)
  .sort((a, b) => b.length - a.length)
  .join('|')

const RELATIVE_RE = new RegExp(
  "(?:dans un delai (?:maximum |maximal )?(?:de|d')|sous un delai (?:de|d')|un delai (?:de|d')|delai (?:de|d')|sous|dans les|dans) ?" +
    `(\\d{1,3}|${NUMBER_WORD_ALT}) (jours?|mois|semaines?)(?: (calendaires|ouvres|ouvrables|francs))?(?![a-z])`,
)
/** Point de départ du délai qui n'est pas la date du courrier. */
const NOT_LETTER_ANCHOR =
  /^[^.\n]{0,80}?(?:a compter|a partir|des|apres|suivant)(?: de| du| d')?(?: la| l')? ?(?:premiere )?(?:reception|notification|presentation|remise|infraction|constat|survenance|sinistre|signature)/

function addBusinessDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`)
  let left = days
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1)
    const wd = d.getUTCDay()
    if (wd !== 0 && wd !== 6) left--
  }
  return d.toISOString().slice(0, 10)
}

export function findDeadlineInfo(original: string): DeadlineInfo {
  const folded = fold(original)
  const dates = findDates(folded)

  for (const d of dates) {
    if (isDeadlineDate(folded, d)) return { deadline: { iso: d.iso, source: excerpt(original, d.start, d.end) }, needsReceptionDate: false }
  }

  const rel = RELATIVE_RE.exec(folded)
  if (!rel) return { deadline: null, needsReceptionDate: false }
  const raw = rel[1] ?? ''
  const n = /^\d/.test(raw) ? Number(raw) : (NUMBER_WORDS[raw] ?? 0)
  if (n <= 0) return { deadline: null, needsReceptionDate: false }
  const afterRel = folded.slice(rel.index + rel[0].length)
  const base = NOT_LETTER_ANCHOR.test(afterRel) ? null : letterDate(original, folded, dates)
  if (!base) return { deadline: null, needsReceptionDate: true }
  const unit = rel[2] ?? ''
  let iso: string
  if (unit.startsWith('mois')) iso = addMonths(base, n)
  else if (unit.startsWith('semaine')) iso = addDays(base, n * 7)
  else if (rel[3] === 'ouvres' || rel[3] === 'ouvrables') iso = addBusinessDays(base, n)
  else iso = addDays(base, n)
  return {
    deadline: { iso, source: `${original.slice(rel.index, rel.index + rel[0].length).trim()} (à compter du courrier)` },
    needsReceptionDate: false,
  }
}

export function findDeadline(original: string): DateLimite | null {
  return findDeadlineInfo(original).deadline
}

const NUM = '(\\d{1,3}(?:[ .]\\d{3})+|\\d+)(?:[,.](\\d{1,2})(?!\\d))?'
const AMOUNT_AFTER_RE = new RegExp(`(?<![\\d,.])${NUM} ?(?:€|euros?|eur)(?![a-z])`, 'g')
const AMOUNT_BEFORE_RE = new RegExp(`(?<![a-z\\d])(?:€|eur) ?${NUM}(?![\\d]|[,.]\\d)`, 'g')
const AMOUNT_CUES =
  /(montant|somme|total|solde|reste|regler|payer|verser|rembourser|dette|indu|loyer|due?s?|amende|penalite|redevance|cotisations?)[^\n]{0,40}$/

export function findAmount(original: string): Montant | null {
  const folded = fold(original)
  const found: Array<{ valeur: number; texte: string; cued: boolean; start: number }> = []
  for (const re of [AMOUNT_AFTER_RE, AMOUNT_BEFORE_RE]) {
    for (const m of folded.matchAll(re)) {
      const start = m.index ?? 0
      const intPart = (m[1] ?? '0').replace(/[ .]/g, '')
      const valeur = Number(`${intPart}.${m[2] ?? '0'}`)
      const cued = AMOUNT_CUES.test(folded.slice(Math.max(0, start - 50), start))
      found.push({ valeur, texte: original.slice(start, start + m[0].length), cued, start })
    }
  }
  found.sort((a, b) => a.start - b.start)
  const best = found.find((f) => f.cued) ?? found[0]
  return best ? { valeur: best.valeur, texte: best.texte } : null
}
