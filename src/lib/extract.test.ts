import { describe, expect, it, vi } from 'vitest'
import { createExtractor, detectKind, ExtractError, MAX_FILE_SIZE, type ExtractBackends } from './extract'
import { isScannedPdf, MAX_OCR_PAGES, MAX_RENDER_SIDE, MIN_CHARS_PER_PAGE, renderScale } from './pdf-scan'

const TEXTE_LONG = 'Texte du PDF avec largement assez de caractères pour une page.'

function backends(over: Partial<ExtractBackends> = {}): ExtractBackends {
  return {
    pdfText: vi.fn().mockResolvedValue({ pages: [TEXTE_LONG], numPages: 1 }),
    pdfOcr: vi.fn().mockResolvedValue({ text: 'Texte OCR du scan', pagesRead: 1, numPages: 1 }),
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
    expect(b.pdfOcr).toHaveBeenCalledWith(expect.anything(), MAX_OCR_PAGES, expect.any(Function))
  })
  it('OCR sans résultat : erreur « empty »', async () => {
    const b = backends({
      pdfText: scan(),
      pdfOcr: vi.fn().mockResolvedValue({ text: ' ', pagesRead: 1, numPages: 1 }),
    })
    expect(await code(createExtractor(b).extract(file('a.pdf', 'application/pdf')))).toBe('empty')
  })
  it('OCR en échec : erreur « ocr-failed »', async () => {
    const b = backends({ pdfText: scan(), pdfOcr: vi.fn().mockRejectedValue(new Error('boom')) })
    expect(await code(createExtractor(b).extract(file('a.pdf', 'application/pdf')))).toBe('ocr-failed')
  })
  it('plus de 5 pages : prévient que seules 5 pages sont lues', async () => {
    const b = backends({ pdfText: scan(8) })
    const onNotice = vi.fn()
    await createExtractor(b).extract(file('a.pdf', 'application/pdf'), undefined, onNotice)
    expect(onNotice).toHaveBeenCalledTimes(1)
    expect(onNotice.mock.calls[0]?.[0]).toMatch(/8 pages.*5 premières/)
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
        return { text: 'ok', pagesRead: 1, numPages: 1 }
      }),
    })
    const seen: number[] = []
    await createExtractor(b).extract(file('a.pdf', 'application/pdf'), (p) => seen.push(p))
    expect(seen).toEqual([...seen].sort((a, c) => a - c))
    expect(seen.at(-1)).toBe(1)
  })
})

describe('isScannedPdf', () => {
  it('texte abondant : pas un scan', () => {
    expect(isScannedPdf([TEXTE_LONG, TEXTE_LONG], 2)).toBe(false)
  })
  it('aucune couche texte : scan', () => {
    expect(isScannedPdf(['', ' \n '], 2)).toBe(true)
    expect(isScannedPdf([], 0)).toBe(true)
  })
  it('très peu de caractères par page (numéros de page, filigrane) : scan', () => {
    expect(isScannedPdf(['1', '2', '3'], 3)).toBe(true)
  })
  it('seuil moyen par page, espaces ignorés', () => {
    expect(isScannedPdf(['a'.repeat(MIN_CHARS_PER_PAGE)], 1)).toBe(false)
    expect(isScannedPdf(['a'.repeat(MIN_CHARS_PER_PAGE - 1)], 1)).toBe(true)
    expect(isScannedPdf([' '.repeat(500) + 'abc'], 1)).toBe(true)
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
