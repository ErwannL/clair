/// <reference types="vitest/config" />
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

const require = createRequire(import.meta.url)
const pkgDir = (name: string) => dirname(require.resolve(`${name}/package.json`))

/**
 * Sert le moteur OCR (worker tesseract, cœur WASM LSTM, données « fra ») depuis l'application
 * elle-même : /tesseract/… en dev et dist/tesseract/… au build. Aucun CDN.
 * Le cœur est choisi par tesseract.js selon le support SIMD du navigateur (3 variantes copiées).
 */
function tesseractAssets(): Plugin {
  const tess = pkgDir('tesseract.js')
  const core = pkgDir('tesseract.js-core')
  const lang = join(pkgDir('@tesseract.js-data/fra'), '4.0.0_best_int')
  const files: Record<string, string> = {
    'tesseract/worker.min.js': join(tess, 'dist/worker.min.js'),
    'tesseract/lang/fra.traineddata.gz': join(lang, 'fra.traineddata.gz'),
  }
  for (const v of ['', '-simd', '-relaxedsimd']) {
    const name = `tesseract-core${v}-lstm.wasm.js`
    files[`tesseract/core/${name}`] = join(core, name)
  }
  let base = '/'
  return {
    name: 'clair-tesseract-assets',
    configResolved(config) {
      base = config.base.endsWith('/') ? config.base : `${config.base}/`
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0] ?? ''
        const key = path.startsWith(base) ? path.slice(base.length) : ''
        const file = files[key]
        if (!file) return next()
        res.setHeader('Content-Type', key.endsWith('.js') ? 'text/javascript' : 'application/gzip')
        res.end(readFileSync(file))
      })
    },
    generateBundle() {
      for (const [fileName, file] of Object.entries(files)) {
        this.emitFile({ type: 'asset', fileName, source: readFileSync(file) })
      }
    },
  }
}

export default defineConfig({
  plugins: [react(), tesseractAssets()],
  test: {
    environment: 'jsdom',
    globals: false,
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
