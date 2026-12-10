import ICAL from 'ical.js'
import { describe, expect, it } from 'vitest'
import { buildIcs, escapeText, foldLine, formatUtcStamp, icsDescription, icsFilename } from './ics'

const NOW = new Date(Date.UTC(2026, 11, 10, 9, 5, 7))
const etapes = ['Relisez le courrier, puis répondez ; gardez une copie.', 'Chemin C:\\dossier']

function unfold(ics: string): string[] {
  return ics.replace(/\r\n /g, '').split('\r\n')
}

describe('ics', () => {
  it('échappe \\ ; , et retours à la ligne', () => {
    expect(escapeText('a\\b;c,d\ne\r\nf')).toBe('a\\\\b\\;c\\,d\\ne\\nf')
  })

  it('plie à 75 octets maximum, sans couper un caractère UTF-8', () => {
    const long = 'DESCRIPTION:' + 'é'.repeat(100) + ' fin'
    const folded = foldLine(long)
    const physical = folded.split('\r\n')
    expect(physical.length).toBeGreaterThan(1)
    const enc = new TextEncoder()
    for (const l of physical) expect(enc.encode(l).length).toBeLessThanOrEqual(75)
    for (const l of physical.slice(1)) expect(l.startsWith(' ')).toBe(true)
    expect(folded.replace(/\r\n /g, '')).toBe(long)
    expect(foldLine('court')).toBe('court')
  })

  it('formate DTSTAMP en UTC', () => {
    expect(formatUtcStamp(NOW)).toBe('20261210T090507Z')
  })

  it('produit un VCALENDAR valide : CRLF, structure, journée entière, alarmes', () => {
    const ics = buildIcs({ categorie: 'caf', dateLimiteIso: '2027-01-15', etapes, now: NOW, uid: 'abc@clair.local' })
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true)
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    expect(ics.replace(/\r\n/g, '')).not.toMatch(/[\r\n]/)
    const lines = unfold(ics)
    expect(lines).toContain('VERSION:2.0')
    expect(lines).toContain('UID:abc@clair.local')
    expect(lines).toContain('DTSTAMP:20261210T090507Z')
    expect(lines).toContain('DTSTART;VALUE=DATE:20270115')
    expect(lines).toContain('DTEND;VALUE=DATE:20270116')
    expect(lines).toContain('SUMMARY:Date limite : courrier CAF')
    expect(lines.filter((l) => l === 'BEGIN:VALARM')).toHaveLength(2)
    expect(lines.filter((l) => l === 'ACTION:DISPLAY')).toHaveLength(2)
    expect(lines).toContain('TRIGGER:-P2DT15H')
    expect(lines).toContain('TRIGGER:-PT15H')
    const enc = new TextEncoder()
    for (const l of ics.split('\r\n')) expect(enc.encode(l).length).toBeLessThanOrEqual(75)
  })

  it('description : étapes échappées + avertissement information générale', () => {
    const lines = unfold(buildIcs({ categorie: 'amende', dateLimiteIso: '2027-01-15', etapes, now: NOW }))
    const desc = lines.find((l) => l.startsWith('DESCRIPTION:Étapes'))
    expect(desc).toBeDefined()
    expect(desc).toContain('1. Relisez le courrier\\, puis répondez \\; gardez une copie.')
    expect(desc).toContain('C:\\\\dossier')
    expect(desc).toContain('Information générale')
    expect(desc).toContain('\\n')
  })

  it('DTEND gère le passage de fin de mois et d’année', () => {
    const lines = unfold(buildIcs({ categorie: 'autre', dateLimiteIso: '2026-12-31', etapes: [], now: NOW }))
    expect(lines).toContain('DTSTART;VALUE=DATE:20261231')
    expect(lines).toContain('DTEND;VALUE=DATE:20270101')
  })

  it('UID unique d’un appel à l’autre', () => {
    const uid = (s: string) => unfold(s).find((l) => l.startsWith('UID:'))
    const a = buildIcs({ categorie: 'caf', dateLimiteIso: '2027-01-15', etapes, now: NOW })
    const b = buildIcs({ categorie: 'caf', dateLimiteIso: '2027-01-15', etapes, now: NOW })
    expect(uid(a)).not.toBe(uid(b))
  })

  it('est relu sans erreur par ical.js : VEVENT, DTSTART VALUE=DATE, 2 VALARM, échappement aller-retour', () => {
    const steps = ['Relisez, puis répondez ; gardez une copie.', 'Chemin C:\\dossier\nLigne suivante', 'Accents é à ç et émoji-free']
    const ics = buildIcs({ categorie: 'urssaf', dateLimiteIso: '2027-03-03', etapes: steps, now: NOW, uid: 'rt@clair.local' })
    const jcal = ICAL.parse(ics)
    const cal = new ICAL.Component(jcal)
    expect(cal.name).toBe('vcalendar')
    const events = cal.getAllSubcomponents('vevent')
    expect(events).toHaveLength(1)
    const ev = events[0]!
    const dtstart = ev.getFirstProperty('dtstart')!
    expect(dtstart.type).toBe('date') // DTSTART;VALUE=DATE (ical.js retire le paramètre redondant)
    expect(dtstart.getFirstValue()?.toString()).toBe('2027-03-03')
    expect(ev.getFirstProperty('dtend')!.getFirstValue()?.toString()).toBe('2027-03-04')
    expect(ev.getFirstPropertyValue('uid')).toBe('rt@clair.local')
    expect(ev.getFirstPropertyValue('summary')).toBe('Date limite : courrier URSSAF')

    const alarms = ev.getAllSubcomponents('valarm')
    expect(alarms).toHaveLength(2)
    const triggers = alarms.map((a) => String(a.getFirstPropertyValue('trigger')))
    expect(triggers).toEqual(['-P2DT15H', '-PT15H'])
    const seconds = alarms.map((a) => (a.getFirstProperty('trigger')!.getFirstValue() as { toSeconds(): number }).toSeconds())
    expect(seconds).toEqual([-(2 * 24 + 15) * 3600, -15 * 3600])
    for (const a of alarms) expect(a.getFirstPropertyValue('action')).toBe('DISPLAY')

    // échappement aller-retour : la description relue contient exactement les étapes d'origine
    const description = String(ev.getFirstPropertyValue('description'))
    expect(description).toBe(icsDescription(steps))
    expect(description).toContain('Relisez, puis répondez ; gardez une copie.')
    expect(description).toContain('C:\\dossier\nLigne suivante')
  })

  it('aucune donnée personnelle dans le résumé ; date invalide refusée', () => {
    expect(() => buildIcs({ categorie: 'caf', dateLimiteIso: '15/01/2027', etapes, now: NOW })).toThrow()
    expect(icsFilename('bail', '2027-01-20')).toBe('rappel-clair-bail-2027-01-20.ics')
  })
})
