/**
 * Extraction de texte d'un fichier (PDF ou image), 100 % dans le navigateur.
 * Le contenu du fichier n'est jamais envoyé à un serveur.
 */
import { MAX_OCR_PAGES, noticeTooManyPages, planOcr, renderScale } from './pdf-scan'

export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 Mo

export type ExtractErrorCode =
  | 'unsupported-type'
  | 'too-large'
  | 'pdf-failed'
  | 'ocr-failed'
  | 'empty'

const MESSAGES: Record<ExtractErrorCode, string> = {
  'unsupported-type':
    'Ce type de fichier n’est pas pris en charge. Choisissez un PDF ou une image JPG, PNG ou WEBP, ou collez le texte du courrier.',
  'too-large': 'Ce fichier dépasse 10 Mo. Choisissez un fichier plus léger ou collez le texte du courrier.',
  'pdf-failed': 'Impossible de lire ce PDF. Il est peut-être protégé ou abîmé. Vous pouvez coller le texte du courrier.',
  'ocr-failed':
    'La reconnaissance du texte a échoué. Essayez avec un document plus net ou collez le texte du courrier.',
  empty: 'Aucun texte n’a été trouvé dans ce fichier. Essayez une image plus nette ou collez le texte du courrier.',
}

export class ExtractError extends Error {
  readonly code: ExtractErrorCode
  constructor(code: ExtractErrorCode) {
    super(MESSAGES[code])
    this.name = 'ExtractError'
    this.code = code
  }
}

/** Message utilisateur pour n'importe quelle erreur. */
export function errorMessage(err: unknown): string {
  if (err instanceof ExtractError) return err.message
  return 'Une erreur est survenue pendant la lecture du fichier. Vous pouvez coller le texte du courrier.'
}

export type FileKind = 'pdf' | 'image'

export function detectKind(file: Pick<File, 'name' | 'type'>): FileKind | null {
  const name = file.name.toLowerCase()
  if (file.type === 'application/pdf' || name.endsWith('.pdf')) return 'pdf'
  if (
    ['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
    /\.(jpe?g|png|webp)$/.test(name)
  ) {
    return 'image'
  }
  return null
}

/** Progression entre 0 et 1. */
export type ProgressCallback = (progress: number) => void
/** Information non bloquante à montrer à l'utilisateur (ex. PDF tronqué à 5 pages). */
export type NoticeCallback = (message: string) => void

export interface TextExtractor {
  extract(file: File, onProgress?: ProgressCallback, onNotice?: NoticeCallback): Promise<string>
}

export interface PdfTextResult {
  /** Texte de chaque page (couche texte du PDF). */
  pages: string[]
  numPages: number
}

export interface PdfOcrResult {
  /** Texte reconnu, une entrée par page demandée (même ordre que `pageIndices`). */
  texts: string[]
}

export interface ExtractBackends {
  pdfText(file: File, onProgress: ProgressCallback): Promise<PdfTextResult>
  /** Rend les pages demandées (index 0-based) en canvas puis les passe à l'OCR. */
  pdfOcr(file: File, pageIndices: number[], onProgress: ProgressCallback): Promise<PdfOcrResult>
  ocr(file: File, onProgress: ProgressCallback): Promise<string>
}

async function loadPdf(file: File) {
  const pdfjs = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  return pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
}

export const defaultBackends: ExtractBackends = {
  async pdfText(file, onProgress) {
    const doc = await loadPdf(file)
    const pages: string[] = []
    try {
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i)
        const content = await page.getTextContent()
        let line = ''
        for (const item of content.items) {
          if ('str' in item) line += item.str + (item.hasEOL ? '\n' : ' ')
        }
        pages.push(line)
        onProgress(i / doc.numPages)
      }
      return { pages, numPages: doc.numPages }
    } finally {
      await doc.loadingTask.destroy()
    }
  },

  async pdfOcr(file, pageIndices, onProgress) {
    const { createOcrEngine } = await import('./ocr')
    const doc = await loadPdf(file)
    const count = pageIndices.length
    const texts: string[] = []
    try {
      const engine = await createOcrEngine()
      try {
        for (let i = 1; i <= count; i++) {
          const page = await doc.getPage((pageIndices[i - 1] ?? 0) + 1)
          const base = page.getViewport({ scale: 1 })
          const viewport = page.getViewport({ scale: renderScale(base.width, base.height) })
          const canvas = document.createElement('canvas')
          canvas.width = Math.ceil(viewport.width)
          canvas.height = Math.ceil(viewport.height)
          await page.render({ canvas, viewport }).promise
          texts.push(await engine.recognize(canvas, (p) => onProgress((i - 1 + p) / count)))
          canvas.width = 0
          canvas.height = 0
          onProgress(i / count)
        }
      } finally {
        await engine.terminate()
      }
    } finally {
      await doc.loadingTask.destroy()
    }
    return { texts }
  },

  async ocr(file, onProgress) {
    const { createOcrEngine } = await import('./ocr')
    const engine = await createOcrEngine()
    try {
      return await engine.recognize(file, onProgress)
    } finally {
      await engine.terminate()
    }
  },
}

/** Part de la progression réservée à la lecture de la couche texte du PDF. */
const PROBE_SHARE = 0.05

export function createExtractor(backends: ExtractBackends = defaultBackends): TextExtractor {
  return {
    async extract(file, onProgress = () => {}, onNotice = () => {}) {
      const kind = detectKind(file)
      if (kind === null) throw new ExtractError('unsupported-type')
      if (file.size > MAX_FILE_SIZE) throw new ExtractError('too-large')

      let text: string
      if (kind === 'pdf') {
        let probe: PdfTextResult
        try {
          probe = await backends.pdfText(file, (p) => onProgress(p * PROBE_SHARE))
        } catch {
          throw new ExtractError('pdf-failed')
        }
        // Page par page : OCR si la couche texte de CETTE page est quasi vide (5 pages OCRisées max).
        const plan = planOcr(probe.pages, MAX_OCR_PAGES)
        const pages = [...probe.pages]
        if (plan.indices.length > 0) {
          if (plan.total > MAX_OCR_PAGES) onNotice(noticeTooManyPages(plan.total))
          try {
            const res = await backends.pdfOcr(file, plan.indices, (p) =>
              onProgress(PROBE_SHARE + p * (1 - PROBE_SHARE)),
            )
            plan.indices.forEach((pageIndex, k) => {
              pages[pageIndex] = res.texts[k] ?? ''
            })
          } catch {
            throw new ExtractError('ocr-failed')
          }
        } else {
          onProgress(1)
        }
        text = pages.join('\n\n')
        if (text.trim().length === 0) throw new ExtractError('empty')
      } else {
        try {
          text = await backends.ocr(file, onProgress)
        } catch {
          throw new ExtractError('ocr-failed')
        }
        if (text.trim().length === 0) throw new ExtractError('empty')
      }
      return text.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
    },
  }
}

export const extractor: TextExtractor = createExtractor()
