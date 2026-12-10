import { describe, expect, it, vi } from 'vitest'
import { createExtractor, detectKind, ExtractError, MAX_FILE_SIZE, type ExtractBackends } from './extract'

function backends(over: Partial<ExtractBackends> = {}): ExtractBackends {
  return {
    pdfText: vi.fn().mockResolvedValue('Texte du PDF'),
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
    expect(await createExtractor(b).extract(file('a.pdf', 'application/pdf'))).toBe('Texte du PDF')
    expect(b.ocr).not.toHaveBeenCalled()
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
  it('PDF scanné sans texte : message clair', async () => {
    const b = backends({ pdfText: vi.fn().mockResolvedValue('  \n ') })
    expect(await code(createExtractor(b).extract(file('a.pdf', 'application/pdf')))).toBe('pdf-no-text')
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
