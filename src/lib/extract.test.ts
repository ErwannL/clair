import { describe, expect, it, vi } from 'vitest'
import { createExtractor, detectKind, ExtractError, MAX_FILE_SIZE, type ExtractBackends } from './extract'
import { MAX_RENDER_SIDE, MIN_CHARS_PER_PAGE, pageNeedsOcr, planOcr, renderScale } from './pdf-scan'

const TEXTE_LONG = 'Texte du PDF avec largement assez de caractères pour une page.'

function backends(over: Partial<ExtractBackends> = {}): ExtractBackends {
  return {
    pdfText: vi.fn().mockResolvedValue({ pages: [TEXTE_LONG], numPages: 1 }),
    pdfOcr: vi.fn().mockResolvedValue({ texts: ['Texte OCR du scan'] }),
    ocr: vi.fn().mockResolvedValue('Texte OCR'),
    ...over,
  }
}
const file = (name: string, type: string, size = 10) => {
  const f = new File(['x'], name, { type })
  Object.defineProperty(f, 'size', { value: size })
  return f
}
async function code(p: Promise<unknown>) {
  try {
    await p
  } catch (e) {
    return e instanceof ExtractError ? e.code : 'other'
  }
  return 'none'
}

describe('detectKind', () => {
  it('reconnaît PDF et images', () => {
    expect(detectKind({ name: 'a.pdf', type: 'application/pdf' })).toBe('pdf')
    expect(detectKind({ name: 'a.JPG', type: '' })).toBe('image')
    expect(detectKind({ name: 'a', type: 'image/webp' })).toBe('image')
    expect(detectKind({ name: 'a.gif', type: 'image/gif' })).toBeNull()
  })
})

describe('extractor', () => {
  it('extrait le texte d’un PDF', async () => {
    const b = backends()
    expect(await createExtractor(b).extract(file('a.pdf', 'application/pdf'))).toBe(TEXTE_LONG)
    expect(b.ocr).not.toHaveBeenCalled()
    expect(b.pdfOcr).not.toHaveBeenCalled()
  })
  it('passe par l’OCR pour une image et relaie la progression', async () => {
    const b = backends({
      ocr: vi.fn(async (_f, p) => {
        p(0.5)
        return 'Texte OCR'
      }),
    })
    const onProgress = vi.fn()
    expect(await createExtractor(b).extract(file('a.png', 'image/png'), onProgress)).toBe('Texte OCR')
    expect(onProgress).toHaveBeenCalledWith(0.5)
  })
  it('refuse un type non supporté', async () => {
    expect(await code(createExtractor(backends()).extract(file('a.docx', 'application/msword')))).toBe('unsupported-type')
  })
  it('refuse un fichier de plus de 10 Mo', async () => {
    expect(await code(createExtractor(backends()).extract(file('a.pdf', 'application/pdf', MAX_FILE_SIZE + 1)))).toBe('too-large')
  })
  it('PDF illisible', async () => {
    const b = backends({ pdfText: vi.fn().mockRejectedValue(new Error('boom')) })
    expect(await code(createExtractor(b).extract(file('a.pdf', 'application/pdf')))).toBe('pdf-failed')
  })
  it('échec OCR', async () => {
    const b = backends({ ocr: vi.fn().mockRejectedValue(new Error('boom')) })
    expect(await code(createExtractor(b).extract(file('a.jpg', 'image/jpeg')))).toBe('ocr-failed')
  })
  it('OCR sans texte', async () => {
    const b = backends({ ocr: vi.fn().mockResolvedValue('') })
    expect(await code(createExtractor(b).extract(file('a.jpg', 'image/jpeg')))).toBe('empty')
  })
})

describe('PDF scanné', () => {
  const scan = (numPages = 1) => vi.fn().mockResolvedValue({ pages: Array<string>(numPages).fill('  \n '), numPages })

  it('sans couche texte : bascule sur l’OCR des pages', async () => {
    const b = backends({ pdfText: scan() })
    expect(await createExtractor(b).extract(file('a.pdf', 'application/pdf'))).toBe('Texte OCR du scan')
    expect(b.pdfOcr).toHaveBeenCalledWith(expect.anything(), [0], expect.any(Function))
  })
  it('OCR sans résultat : erreur « empty »', async () => {
    const b = backends({
      pdfText: scan(),
      pdfOcr: vi.fn().mockResolvedValue({ texts: [' '] }),
    })
    expect(await code(createExtractor(b).extract(file('a.pdf', 'application/pdf')))).toBe('empty')
  })
  it('OCR en échec : erreur « ocr-failed »', async () => {
    const b = backends({ pdfText: scan(), pdfOcr: vi.fn().mockRejectedValue(new Error('boom')) })
    expect(await code(createExtractor(b).extract(file('a.pdf', 'application/pdf')))).toBe('ocr-failed')
  })
  it('plus de 5 pages : prévient que seules 5 pages sont lues', async () => {
    const b = backends({
      pdfText: scan(8),
      pdfOcr: vi.fn().mockResolvedValue({ texts: ['a', 'b', 'c', 'd', 'e'] }),
    })
    const onNotice = vi.fn()
    await createExtractor(b).extract(file('a.pdf', 'application/pdf'), undefined, onNotice)
    expect(onNotice).toHaveBeenCalledTimes(1)
    expect(onNotice.mock.calls[0]?.[0]).toMatch(/8 pages.*5 premières/)
    expect(b.pdfOcr).toHaveBeenCalledWith(expect.anything(), [0, 1, 2, 3, 4], expect.any(Function))
  })
  it('5 pages ou moins : pas d’avertissement', async () => {
    const b = backends({ pdfText: scan(5) })
    const onNotice = vi.fn()
    await createExtractor(b).extract(file('a.pdf', 'application/pdf'), undefined, onNotice)
    expect(onNotice).not.toHaveBeenCalled()
  })
  it('PDF avec texte : ni OCR ni avertissement, même au-delà de 5 pages', async () => {
    const b = backends({ pdfText: vi.fn().mockResolvedValue({ pages: Array(7).fill(TEXTE_LONG), numPages: 7 }) })
    const onNotice = vi.fn()
    await createExtractor(b).extract(file('a.pdf', 'application/pdf'), undefined, onNotice)
    expect(b.pdfOcr).not.toHaveBeenCalled()
    expect(onNotice).not.toHaveBeenCalled()
  })
  it('progression monotone de 0 à 1', async () => {
    const b = backends({
      pdfText: vi.fn(async (_f, p) => {
        p(1)
        return { pages: [''], numPages: 1 }
      }),
      pdfOcr: vi.fn(async (_f, _m, p) => {
        p(0.5)
        p(1)
        return { texts: ['ok'] }
      }),
    })
    const seen: number[] = []
    await createExtractor(b).extract(file('a.pdf', 'application/pdf'), (p) => seen.push(p))
    expect(seen).toEqual([...seen].sort((a, c) => a - c))
    expect(seen.at(-1)).toBe(1)
  })
})

describe('PDF mixte (page par page)', () => {
  const mixte = (pages: string[]) => vi.fn().mockResolvedValue({ pages, numPages: pages.length })

  it('OCRise uniquement les pages sans texte et assemble dans l’ordre', async () => {
    const b = backends({
      pdfText: mixte([TEXTE_LONG, '', TEXTE_LONG + ' bis', '3']),
      pdfOcr: vi.fn().mockResolvedValue({ texts: ['Scan page 2', 'Scan page 4'] }),
    })
    const out = await createExtractor(b).extract(file('a.pdf', 'application/pdf'))
    expect(b.pdfOcr).toHaveBeenCalledWith(expect.anything(), [1, 3], expect.any(Function))
    expect(out).toBe([TEXTE_LONG, 'Scan page 2', TEXTE_LONG + ' bis', 'Scan page 4'].join('\n\n'))
  })
  it('la limite de 5 s’applique aux pages à OCRiser, pas au total : pas d’avertissement', async () => {
    const pages = [TEXTE_LONG, TEXTE_LONG, '', TEXTE_LONG, '', TEXTE_LONG, '', TEXTE_LONG, '', '']
    const b = backends({ pdfText: mixte(pages), pdfOcr: vi.fn().mockResolvedValue({ texts: ['a', 'b', 'c', 'd', 'e'] }) })
    const onNotice = vi.fn()
    await createExtractor(b).extract(file('a.pdf', 'application/pdf'), undefined, onNotice)
    expect(b.pdfOcr).toHaveBeenCalledWith(expect.anything(), [2, 4, 6, 8, 9], expect.any(Function))
    expect(onNotice).not.toHaveBeenCalled()
  })
  it('plus de 5 pages à OCRiser : avertissement, et le texte des autres pages est conservé', async () => {
    const pages = [TEXTE_LONG, '', '', '', '', '', '', TEXTE_LONG]
    const b = backends({ pdfText: mixte(pages), pdfOcr: vi.fn().mockResolvedValue({ texts: ['1', '2', '3', '4', '5'] }) })
    const onNotice = vi.fn()
    const out = await createExtractor(b).extract(file('a.pdf', 'application/pdf'), undefined, onNotice)
    expect(onNotice.mock.calls[0]?.[0]).toMatch(/6 pages.*5 premières/)
    expect(b.pdfOcr).toHaveBeenCalledWith(expect.anything(), [1, 2, 3, 4, 5], expect.any(Function))
    expect(out.startsWith(TEXTE_LONG)).toBe(true)
    expect(out.endsWith(TEXTE_LONG)).toBe(true)
  })
})

describe('pageNeedsOcr / planOcr', () => {
  it('seuil par page, espaces ignorés', () => {
    expect(pageNeedsOcr('a'.repeat(MIN_CHARS_PER_PAGE))).toBe(false)
    expect(pageNeedsOcr('a'.repeat(MIN_CHARS_PER_PAGE - 1))).toBe(true)
    expect(pageNeedsOcr(' '.repeat(500) + 'abc')).toBe(true)
    expect(pageNeedsOcr('')).toBe(true)
  })
  it('planOcr : indices limités et total', () => {
    expect(planOcr([TEXTE_LONG, '', '1'], 5)).toEqual({ indices: [1, 2], total: 2 })
    expect(planOcr(['', '', ''], 2)).toEqual({ indices: [0, 1], total: 3 })
    expect(planOcr([], 5)).toEqual({ indices: [], total: 0 })
  })
})

describe('renderScale', () => {
  it('échelle 2 pour une page A4', () => {
    expect(renderScale(595, 842)).toBe(2)
  })
  it('limite les très grandes pages', () => {
    expect(renderScale(5000, 3000) * 5000).toBeLessThanOrEqual(MAX_RENDER_SIDE)
  })
})
