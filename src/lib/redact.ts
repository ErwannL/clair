/**
 * Masquage des données sensibles AVANT tout envoi à l'IA.
 * Fonctionne uniquement côté client, sans aucun appel réseau.
 */

export type FindingType =
  | 'numero-fiscal'
  | 'securite-sociale'
  | 'iban'
  | 'adresse'
  | 'email'
  | 'telephone'

export interface Finding {
  type: FindingType
  original: string
  /** Index de début (inclus) dans le texte d'origine. */
  start: number
  /** Index de fin (exclu) dans le texte d'origine. */
  end: number
}

export const PLACEHOLDERS: Record<FindingType, string> = {
  'numero-fiscal': '[NUMÉRO FISCAL MASQUÉ]',
  'securite-sociale': '[NUMÉRO DE SÉCURITÉ SOCIALE MASQUÉ]',
  iban: '[IBAN MASQUÉ]',
  adresse: '[ADRESSE MASQUÉE]',
  email: '[EMAIL MASQUÉ]',
  telephone: '[TÉLÉPHONE MASQUÉ]',
}

export const TYPE_LABELS: Record<FindingType, string> = {
  'numero-fiscal': 'Numéro fiscal',
  'securite-sociale': 'Numéro de sécurité sociale',
  iban: 'IBAN',
  adresse: 'Adresse',
  email: 'Adresse email',
  telephone: 'Téléphone',
}

interface Span {
  start: number
  end: number
}

type Detector = (text: string) => Span[]

const IBAN_LENGTHS: Record<string, number> = {
  FR: 27, MC: 27, DE: 22, BE: 16, ES: 24, IT: 27, GB: 22, CH: 21,
  LU: 20, NL: 18, PT: 25, AT: 20, IE: 22,
}

function regexDetector(re: RegExp): Detector {
  const global = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')
  return (text) =>
    Array.from(text.matchAll(global), (m) => {
      const start = m.index ?? 0
      return { start, end: start + m[0].length }
    })
}

const ibanDetector: Detector = (text) => {
  const spans: Span[] = []
  const re = /(?<![A-Za-z0-9])[A-Z]{2}\d{2}(?: ?[A-Z0-9]{4}){3,7}(?: ?[A-Z0-9]{1,4})?(?![A-Za-z0-9])/g
  for (const m of text.matchAll(re)) {
    const start = m.index ?? 0
    const raw = m[0]
    const expected = IBAN_LENGTHS[raw.slice(0, 2)]
    let end = raw.length
    let compact = 0
    if (expected !== undefined) {
      end = 0
      for (let i = 0; i < raw.length && compact < expected; i++) {
        if (raw[i] !== ' ') compact++
        end = i + 1
      }
      if (compact !== expected) continue
      // le caractère suivant ne doit pas prolonger l'IBAN
      if (/[A-Za-z0-9]/.test(raw[end] ?? '')) continue
    } else {
      compact = raw.replace(/ /g, '').length
      if (compact < 15 || compact > 34) continue
    }
    if (!/\d/.test(raw.slice(2, 4))) continue
    spans.push({ start, end: start + end })
  }
  return spans
}

const emailDetector = regexDetector(
  /(?<![\w.+-])[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/,
)

// 15 chiffres : sexe, année, mois, département (2A/2B Corse), commune, ordre, clé.
const nirDetector = regexDetector(
  /(?<![\dA-Za-z])[12] ?\d{2} ?(?:0[1-9]|1[0-2]|[2-9]\d) ?(?:\d{2}|2[AB]) ?\d{3} ?\d{3} ?\d{2}(?![\dA-Za-z])(?![,.]\d)/,
)

// 13 chiffres commençant par 0 à 3.
const fiscalDetector = regexDetector(
  /(?<![\d,.]|\d |[\d] )[0-3]\d ?\d{2} ?\d{3} ?\d{3} ?\d{3}(?!\d)(?![,.]\d)(?! \d)/,
)

const phoneDetector = regexDetector(
  /(?<![\d.+-])(?:(?:\+|00)33[ .-]?|0)[1-9](?:[ .-]?\d{2}){4}(?!\d)(?![,]\d)/,
)

const STREET_TYPE =
  "(?:rue|avenue|av\\.?|bd\\.?|boulevard|chemin|all[ée]e|impasse|place|route|quai|cours|passage|square|rond-point|lotissement|r[ée]sidence|voie|sentier|promenade|esplanade)"
const CONNECTOR = "(?:de la|de l['’]|de|du|des|d['’]|la|le|les|l['’]|sur|sous|en|et|aux?)"
const CAP_WORD = "\\p{Lu}[\\p{L}'’-]*\\.?"
const STREET_NAME = `(?:${CONNECTOR}\\s*)*(?:${CAP_WORD}|\\d{1,2})(?:[ -](?:${CONNECTOR}\\s*)*${CAP_WORD})*`
const POSTAL = "(?:0[1-9]|[1-8]\\d|9[0-8])\\d{3}"
const CITY = "\\p{Lu}[\\p{L}'’-]*(?:[ -]\\p{Lu}[\\p{L}'’-]*)*(?:\\s+CEDEX(?: \\d{1,2})?)?"
const POSTAL_CITY = `(?<!\\d)${POSTAL}(?!\\d)[ \\t]+(?!(?:euros?|€)\\b)${CITY}`

const streetRe = new RegExp(
  `(?<![\\d\\p{L}])\\d{1,4}(?:[ -]?(?:bis|ter|quater))?,?[ \\t]+${STREET_TYPE}[ \\t]+${STREET_NAME}(?:[ \\t]*,?[ \\t]*\\n?[ \\t]*${POSTAL_CITY})?`,
  'gu',
)
const postalCityRe = new RegExp(POSTAL_CITY, 'gu')

const addressDetector: Detector = (text) => {
  const spans: Span[] = []
  for (const m of text.matchAll(streetRe)) {
    const start = m.index ?? 0
    spans.push({ start, end: start + m[0].length })
  }
  for (const m of text.matchAll(postalCityRe)) {
    const start = m.index ?? 0
    spans.push({ start, end: start + m[0].length })
  }
  return spans
}

// Ordre = priorité en cas de chevauchement.
const DETECTORS: Array<[FindingType, Detector]> = [
  ['iban', ibanDetector],
  ['email', emailDetector],
  ['securite-sociale', nirDetector],
  ['numero-fiscal', fiscalDetector],
  ['telephone', phoneDetector],
  ['adresse', addressDetector],
]

export function redact(text: string): { text: string; findings: Finding[] } {
  const accepted: Finding[] = []
  const overlaps = (s: Span) => accepted.some((f) => s.start < f.end && f.start < s.end)

  for (const [type, detect] of DETECTORS) {
    for (const span of detect(text)) {
      if (overlaps(span)) continue
      accepted.push({ type, original: text.slice(span.start, span.end), start: span.start, end: span.end })
    }
  }

  const findings = accepted.sort((a, b) => a.start - b.start)
  let out = ''
  let cursor = 0
  for (const f of findings) {
    out += text.slice(cursor, f.start) + PLACEHOLDERS[f.type]
    cursor = f.end
  }
  out += text.slice(cursor)
  return { text: out, findings }
}
