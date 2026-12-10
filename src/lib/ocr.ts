/**
 * Moteur OCR (tesseract.js) servi à 100 % par l'application : worker, cœur WASM et
 * données de langue « fra » sont copiés dans dist/tesseract/ au build (voir vite.config.ts).
 * Aucune requête vers un CDN.
 */

export const OCR_DIR = 'tesseract'

export interface OcrPaths {
  workerPath: string
  corePath: string
  langPath: string
}

/** Chemins ABSOLUS (le worker est créé depuis un blob : les chemins relatifs n'y fonctionnent pas). */
export function ocrPaths(baseUrl: string, pageUrl: string): OcrPaths {
  const base = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`
  const abs = (p: string) => new URL(`${base}${OCR_DIR}/${p}`, pageUrl).href
  return {
    workerPath: abs('worker.min.js'),
    corePath: abs('core'),
    langPath: abs('lang'),
  }
}

export type OcrImage = File | Blob | HTMLCanvasElement

export interface OcrEngine {
  /** Reconnaît le texte ; `onProgress` va de 0 à 1 pour cette image. */
  recognize(image: OcrImage, onProgress?: (p: number) => void): Promise<string>
  terminate(): Promise<void>
}

export async function createOcrEngine(): Promise<OcrEngine> {
  const { createWorker } = await import('tesseract.js')
  const paths = ocrPaths(import.meta.env.BASE_URL, window.location.href)
  let current: (p: number) => void = () => {}
  const worker = await createWorker('fra', 1, {
    ...paths,
    gzip: true,
    logger: (m: { status: string; progress: number }) => {
      if (m.status === 'recognizing text') current(m.progress)
    },
  })
  return {
    async recognize(image, onProgress = () => {}) {
      current = onProgress
      const { data } = await worker.recognize(image)
      return data.text
    },
    async terminate() {
      await worker.terminate()
    },
  }
}
