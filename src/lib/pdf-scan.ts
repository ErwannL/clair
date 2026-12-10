/** Décision texte / scan pour un PDF et paramètres de rendu des pages (pour l'OCR). */

export const MAX_OCR_PAGES = 5
/** En dessous de ce nombre moyen de caractères (hors espaces) par page, on considère le PDF comme un scan. */
export const MIN_CHARS_PER_PAGE = 40
/** Échelle de rendu des pages scannées avant OCR. */
export const RENDER_SCALE = 2
/** Plus grand côté (px) d'un canvas rendu : évite les pages géantes. */
export const MAX_RENDER_SIDE = 3000

export function isScannedPdf(pages: readonly string[], numPages: number): boolean {
  if (numPages <= 0) return true
  const chars = pages.reduce((n, p) => n + p.replace(/\s/g, '').length, 0)
  return chars / numPages < MIN_CHARS_PER_PAGE
}

export function renderScale(width: number, height: number): number {
  const side = Math.max(width, height)
  return side * RENDER_SCALE > MAX_RENDER_SIDE ? MAX_RENDER_SIDE / side : RENDER_SCALE
}

export function noticeTooManyPages(numPages: number): string {
  return `Ce PDF compte ${numPages} pages : seules les ${MAX_OCR_PAGES} premières ont été lues. Collez le texte des pages suivantes si elles sont importantes.`
}
