import { CATEGORY_LABELS } from './categories'
import type { Categorie } from './explain/types'

export const ICS_DISCLAIMER =
  'Information générale, pas un conseil juridique. Vérifiez la date et les démarches auprès de l’organisme qui vous a écrit.'

const CRLF = '\r\n'

/** Échappement des valeurs TEXT (RFC 5545 §3.3.11) : \ ; , et retours à la ligne. */
export function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n')
}

const encoder = new TextEncoder()

/** Plie une ligne à 75 octets maximum (UTF-8, sans couper un caractère) ; suites préfixées d'un espace. */
export function foldLine(line: string): string {
  if (encoder.encode(line).length <= 75) return line
  const parts: string[] = []
  let current = ''
  let bytes = 0
  let limit = 75
  for (const ch of line) {
    const size = encoder.encode(ch).length
    if (bytes + size > limit) {
      parts.push(current)
      current = ''
      bytes = 0
      limit = 74 // l'espace de continuation compte dans les 75 octets
    }
    current += ch
    bytes += size
  }
  parts.push(current)
  return parts.join(CRLF + ' ')
}

function pad(n: number, width = 2): string {
  return String(n).padStart(width, '0')
}

export function formatUtcStamp(d: Date): string {
  return (
    `${pad(d.getUTCFullYear(), 4)}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}` +
    `T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`
  )
}

function parseIso(iso: string): { y: number; m: number; d: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!match) throw new Error(`Date limite invalide : ${iso}`)
  return { y: Number(match[1]), m: Number(match[2]), d: Number(match[3]) }
}

function dateValue(y: number, m: number, d: number): string {
  return `${pad(y, 4)}${pad(m)}${pad(d)}`
}

/** Jour suivant (DTEND est exclusif pour un événement « journée entière »). */
function nextDay(iso: string): string {
  const { y, m, d } = parseIso(iso)
  const n = new Date(Date.UTC(y, m - 1, d + 1))
  return dateValue(n.getUTCFullYear(), n.getUTCMonth() + 1, n.getUTCDate())
}

function newUid(): string {
  const id =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
  return `${id}@clair.local`
}

export interface IcsInput {
  categorie: Categorie
  /** Date limite au format AAAA-MM-JJ. */
  dateLimiteIso: string
  etapes: string[]
  /** Pour les tests. */
  now?: Date
  uid?: string
}

export function icsSummary(categorie: Categorie): string {
  return `Date limite : courrier ${CATEGORY_LABELS[categorie]}`
}

export function icsDescription(etapes: string[]): string {
  const steps = etapes.map((s, i) => `${i + 1}. ${s}`).join('\n')
  return `Étapes à suivre :\n${steps}\n\n${ICS_DISCLAIMER}`
}

export function icsFilename(categorie: Categorie, dateLimiteIso: string): string {
  return `rappel-clair-${categorie}-${dateLimiteIso}.ics`
}

/** Génère un fichier iCalendar (RFC 5545) : un événement « journée entière » avec deux alarmes à 9 h (heure locale) : 3 jours et 1 jour avant. */
export function buildIcs({ categorie, dateLimiteIso, etapes, now = new Date(), uid = newUid() }: IcsInput): string {
  const { y, m, d } = parseIso(dateLimiteIso)
  const alarm = (trigger: string) => [
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(icsSummary(categorie))}`,
    `TRIGGER:${trigger}`,
    'END:VALARM',
  ]
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//CLAIR//Rappel date limite//FR',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatUtcStamp(now)}`,
    `DTSTART;VALUE=DATE:${dateValue(y, m, d)}`,
    `DTEND;VALUE=DATE:${nextDay(dateLimiteIso)}`,
    `SUMMARY:${escapeText(icsSummary(categorie))}`,
    `DESCRIPTION:${escapeText(icsDescription(etapes))}`,
    'TRANSP:TRANSPARENT',
    // Début de journée de l'événement tout-jour = 0 h : -P2DT15H = 9 h trois jours avant, -PT15H = 9 h la veille.
    ...alarm('-P2DT15H'),
    ...alarm('-PT15H'),
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.map(foldLine).join(CRLF) + CRLF
}
