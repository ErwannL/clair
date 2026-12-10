import { describe, expect, it } from 'vitest'
import { ocrPaths } from './ocr'

describe('ocrPaths', () => {
  it('chemins absolus, sur la même origine, sans CDN', () => {
    const p = ocrPaths('/', 'http://localhost:4173/')
    expect(p.workerPath).toBe('http://localhost:4173/tesseract/worker.min.js')
    expect(p.corePath).toBe('http://localhost:4173/tesseract/core')
    expect(p.langPath).toBe('http://localhost:4173/tesseract/lang')
  })
  it('respecte un sous-chemin de déploiement (BASE_URL)', () => {
    const p = ocrPaths('/clair', 'https://exemple.github.io/clair/index.html')
    expect(p.langPath).toBe('https://exemple.github.io/clair/tesseract/lang')
  })
})
