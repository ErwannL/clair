/** Décision texte / scan pour un PDF et paramètres de rendu des pages (pour l'OCR). */

export const MAX_OCR_PAGES = 5
/** Seuil de caractères (hors espaces) en dessous duquel une page est considérée comme un scan. */
export const MIN_CHARS_PER_PAGE = 40
/** Échelle de rendu des pages scannées avant OCR. */
export const RENDER_SCALE = 2
/** Plus grand côté (px) d'un canvas rendu : évite les pages géantes. */
export const MAX_RENDER_SIDE = 3000

/** Une page dont la couche texte compte moins de MIN_CHARS_PER_PAGE caractères (hors espaces) est lue par OCR. */
export function pageNeedsOcr(text: string): boolean {
  return text.replace(/\s/g, '').length < MIN_CHARS_PER_PAGE
}

/** Index (0-based) des pages à OCRiser, limités à `max`, et nombre de pages à OCRiser au total. */
export function planOcr(pages: readonly string[], max: number = MAX_OCR_PAGES): { indices: number[]; total: number } {
  const all = pages.flatMap((t, i) => (pageNeedsOcr(t) ? [i] : []))
  return { indices: all.slice(0, max), total: all.length }
}

export function renderScale(width: number, height: number): number {
  const side = Math.max(width, height)
  return side * RENDER_SCALE > MAX_RENDER_SIDE ? MAX_RENDER_SIDE / side : RENDER_SCALE
}

export function noticeTooManyPages(numPages: number): string {
  return `Ce PDF compte ${numPages} pages à lire par reconnaissance de texte : seules les ${MAX_OCR_PAGES} premières ont été lues. Collez le texte des pages suivantes si elles sont importantes.`
}
