/**
 * Extraction de texte d'un fichier (PDF ou image), 100 % dans le navigateur.
 * Le contenu du fichier n'est jamais envoyé à un serveur.
 */

export const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10 Mo

export type ExtractErrorCode =
  | 'unsupported-type'
  | 'too-large'
  | 'pdf-no-text'
  | 'pdf-failed'
  | 'ocr-failed'
  | 'empty'

const MESSAGES: Record<ExtractErrorCode, string> = {
  'unsupported-type':
    'Ce type de fichier n’est pas pris en charge. Choisissez un PDF ou une image JPG, PNG ou WEBP, ou collez le texte du courrier.',
  'too-large': 'Ce fichier dépasse 10 Mo. Choisissez un fichier plus léger ou collez le texte du courrier.',
  'pdf-no-text':
    'Ce PDF ne contient pas de texte (il s’agit probablement d’un scan). Prenez-le en photo ou exportez-le en image JPG ou PNG pour lancer la reconnaissance de texte, ou collez le texte.',
  'pdf-failed': 'Impossible de lire ce PDF. Il est peut-être protégé ou abîmé. Vous pouvez coller le texte du courrier.',
  'ocr-failed':
    'La reconnaissance du texte de l’image a échoué. Essayez avec une photo plus nette ou collez le texte du courrier.',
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

export interface TextExtractor {
  extract(file: File, onProgress?: ProgressCallback): Promise<string>
}

export interface ExtractBackends {
  pdfText(file: File, onProgress: ProgressCallback): Promise<string>
  ocr(file: File, onProgress: ProgressCallback): Promise<string>
}

export const defaultBackends: ExtractBackends = {
  async pdfText(file, onProgress) {
    const pdfjs = await import('pdfjs-dist')
    const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default
    const doc = await pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise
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
    } finally {
      await doc.loadingTask.destroy()
    }
    return pages.join('\n')
  },

  async ocr(file, onProgress) {
    const { createWorker } = await import('tesseract.js')
    const worker = await createWorker('fra', 1, {
      logger: (m: { status: string; progress: number }) => {
        if (m.status === 'recognizing text') onProgress(m.progress)
      },
    })
    try {
      const { data } = await worker.recognize(file)
      return data.text
    } finally {
      await worker.terminate()
    }
  },
}

export function createExtractor(backends: ExtractBackends = defaultBackends): TextExtractor {
  return {
    async extract(file, onProgress = () => {}) {
      const kind = detectKind(file)
      if (kind === null) throw new ExtractError('unsupported-type')
      if (file.size > MAX_FILE_SIZE) throw new ExtractError('too-large')

      let text: string
      if (kind === 'pdf') {
        try {
          text = await backends.pdfText(file, onProgress)
        } catch {
          throw new ExtractError('pdf-failed')
        }
        if (text.trim().length === 0) throw new ExtractError('pdf-no-text')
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
