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
  | 'identifiant'
  | 'nom'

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
  identifiant: '[IDENTIFIANT MASQUÉ]',
  nom: '[NOM MASQUÉ]',
}

export const TYPE_LABELS: Record<FindingType, string> = {
  'numero-fiscal': 'Numéro fiscal',
  'securite-sociale': 'Numéro de sécurité sociale',
  iban: 'IBAN',
  adresse: 'Adresse',
  email: 'Adresse email',
  telephone: 'Téléphone',
  identifiant: 'Identifiant ou référence de dossier',
  nom: 'Nom de personne',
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
  /(?<![\d.+-])(?:(?:\+|00)33[ .-]?|0)\d(?:[ .-]?\d{2}){4}(?!\d)(?![,]\d)/,
)

const STREET_TYPE =
  "(?:rue|avenue|av\\.?|bd\\.?|boulevard|chemin|all[ée]e|impasse|place|route|quai|cours|passage|square|rond-point|lotissement|r[ée]sidence|voie|sentier|promenade|esplanade)"
const CONNECTOR = "(?:de la|de l['’]|de|du|des|d['’]|la|le|les|l['’]|sur|sous|en|et|aux?)"
const CAP_WORD = "\\p{Lu}[\\p{L}'’-]*\\.?"
const STREET_NAME = `(?:${CONNECTOR}\\s*)*(?:${CAP_WORD}|\\d{1,2})(?:[ -](?:${CONNECTOR}\\s*)*${CAP_WORD})*`
// 00000 : code postal fictif des courriers de démonstration.
const POSTAL = "(?:00000|(?:0[1-9]|[1-8]\\d|9[0-8])\\d{3})"
const CITY = "\\p{Lu}[\\p{L}'’-]*(?:[ -]\\p{Lu}[\\p{L}'’-]*)*(?:\\s+CEDEX(?: \\d{1,2})?)?"
const POSTAL_CITY = `(?<!\\d)${POSTAL}(?!\\d)[ \\t]+(?!(?:[Ee]uros?|EUROS?|€))${CITY}`

const streetRe = new RegExp(
  `(?<![\\d\\p{L}])\\d{1,4}(?:[ -]?(?:bis|ter|quater))?,?[ \\t]+${STREET_TYPE}[ \\t]+${STREET_NAME}(?:[ \\t]*,?[ \\t]*\\n?[ \\t]*${POSTAL_CITY})?`,
  'gu',
)
const postalCityRe = new RegExp(POSTAL_CITY, 'gu')
// Code postal + ville seuls sur leur ligne (début de ligne), quel que soit le code.
const postalCityLineRe = new RegExp(
  `^[ \\t]*\\d{5}[ \\t]+(?!(?:[Ee]uros?|EUROS?|€))${CITY}[ \\t]*$`,
  'gmu',
)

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
  for (const m of text.matchAll(postalCityLineRe)) {
    const lead = /^[ \t]*/.exec(m[0])?.[0].length ?? 0
    const trail = /[ \t]*$/.exec(m[0])?.[0].length ?? 0
    const start = (m.index ?? 0) + lead
    spans.push({ start, end: (m.index ?? 0) + m[0].length - trail })
  }
  return spans
}

// --- Identifiants de dossier précédés d'un libellé (le libellé est conservé) ---
const ID_KEYWORD =
  "(?:allocataire|dossier(?: sinistre)?|contrat|police|soci[ée]taire|avis|t[ée]l[ée]paiement|contravention|compte cotisant|sinistre|lot|facture|client)"
const ID_NUM = "(?:n[°º]|num[ée]ro)"
const ID_LABEL = [
  `${ID_NUM}[ \\t]*(?:(?:de|du|d['’])[ \\t]*)?${ID_KEYWORD}`,
  `${ID_KEYWORD}[ \\t]+${ID_NUM}`,
  "r[ée]f[ée]rence(?:[ \\t]+(?:du[ \\t]+dossier|de[ \\t]+l['’]avis|dossier))?",
  "r[ée]f\\.",
  'identifiant',
  'siret',
  'siren',
].join('|')
const idLabelRe = new RegExp(`(?<![\\p{L}\\d])(?:${ID_LABEL})(?![\\p{L}])[ \\t]*[:：]?[ \\t]*`, 'giu')
// Valeur : jetons en majuscules/chiffres (au moins un chiffre dans le premier), séparés par des espaces.
const idValueRe = /(?=[\dA-Z/-]*\d)[\dA-Z][\dA-Z/-]*(?![\p{L}])(?: [\dA-Z/-]+(?![\p{L}]))*/uy

const identifierDetector: Detector = (text) => {
  const spans: Span[] = []
  for (const m of text.matchAll(idLabelRe)) {
    const from = (m.index ?? 0) + m[0].length
    idValueRe.lastIndex = from
    const v = idValueRe.exec(text)
    if (v) spans.push({ start: from, end: from + v[0].length })
  }
  // Plaque d'immatriculation SIV (AA-123-AA).
  for (const m of text.matchAll(/(?<![\p{L}\d-])[A-Z]{2}-\d{3}-[A-Z]{2}(?![\p{L}\d-])/gu)) {
    const start = m.index ?? 0
    spans.push({ start, end: start + m[0].length })
  }
  return spans
}

// --- Noms de personnes ---
const NAME_WORD = "\\p{Lu}[\\p{L}'’-]+"
const CIVILITY_RE = new RegExp(
  `(?<![\\p{L}])(?:M\\.|Mme|Mlle|Mr|Madame|Monsieur|Mademoiselle)[ \\t]+(?!(?:Le|La|Les|Du|De|Des)[ \\t])(${NAME_WORD}(?:[ \\t]+${NAME_WORD}){0,3})`,
  'gu',
)
// Mots qui, en début de ligne, indiquent un organisme ou une formule, pas une personne.
const NOT_A_PERSON =
  /^(?:La|Le|Les|L|Caisse|Agence|Assurances?|Service|Direction|Mutuelle|Minist[èe]re|Mairie|Tr[ée]sor|Centre|Soci[ée]t[ée]|Cabinet|Banque|Pr[ée]fecture|Bonjour|Madame|Monsieur|Cordialement|Bien|Merci|Salutations|Objet|Avis|Votre|Notre|Pi[èe]ces)$/u
// Ligne destinataire « Prénom NOM » (ou « Prénom Nom »), éventuellement suivie de « , … » ou « - … ».
const recipientRe = new RegExp(
  `^[ \\t]*((\\p{Lu}\\p{Ll}+(?:-\\p{Lu}\\p{Ll}+)?)[ \\t]+(\\p{Lu}[\\p{L}'’-]+))(?=[ \\t]*(?:$|,|[-–]))`,
  'gmu',
)

const nameDetector: Detector = (text) => {
  const spans: Span[] = []
  for (const m of text.matchAll(CIVILITY_RE)) {
    const name = m[1] ?? ''
    const start = (m.index ?? 0) + m[0].length - name.length
    spans.push({ start, end: start + name.length })
  }
  for (const m of text.matchAll(recipientRe)) {
    const full = m[1] ?? ''
    if (NOT_A_PERSON.test(m[2] ?? '') || NOT_A_PERSON.test(m[3] ?? '')) continue
    const start = (m.index ?? 0) + m[0].indexOf(full)
    spans.push({ start, end: start + full.length })
  }
  return spans
}

// Ordre = priorité en cas de chevauchement.
const DETECTORS: Array<[FindingType, Detector]> = [
  ['iban', ibanDetector],
  ['email', emailDetector],
  ['identifiant', identifierDetector],
  ['securite-sociale', nirDetector],
  ['numero-fiscal', fiscalDetector],
  ['telephone', phoneDetector],
  ['adresse', addressDetector],
  ['nom', nameDetector],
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
