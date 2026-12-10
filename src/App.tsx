import { useEffect, useRef, useState } from 'react'
import { Disclaimer } from './components/Disclaimer'
import { Importer, type ImporterHandle } from './components/Importer'
import { SiteHeader, Logo, type Theme } from './components/SiteHeader'
import { Hero } from './components/Hero'
import { TrustBand } from './components/TrustBand'
import { HowItWorks } from './components/HowItWorks'
import { ToastProvider } from './components/Toasts'
import { withViewTransition } from './lib/viewTransition'
import { ResultView } from './components/ResultView'
import { extractor as defaultExtractor, type TextExtractor } from './lib/extract'
import { ruleExplainer, type Explainer, type Explanation } from './lib/explain'
import { redact, type Finding } from './lib/redact'
import { useRoute } from './lib/router'
import { ResponseEditor } from './components/ResponseEditor'
import { LegalPage } from './pages/Legal'
import { History } from './components/History'
import {
  clearHistory, deleteEntry, entryFromExplanation, loadHistory, saveIfConsented, type HistoryEntry,
} from './lib/storage'

interface Result {
  maskedText: string
  findings: Finding[]
  explanation: Explanation
}

interface Props {
  extractor?: TextExtractor
  explainer?: Explainer
  now?: Date
}

export function App({ extractor = defaultExtractor, explainer = ruleExplainer, now }: Props) {
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [consent, setConsent] = useState(false)
  const [resetCount, setResetCount] = useState(0)
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory())
  const [theme, setTheme] = useState<Theme>(() =>
    typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: light)').matches ? 'dawn' : 'night')
  const route = useRoute()
  const importerRef = useRef<ImporterHandle>(null)
  const resultRef = useRef<HTMLDivElement>(null)

  // Thème en mémoire uniquement : rien n'est écrit dans localStorage, sessionStorage ni les cookies.
  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    if (route !== '/') window.scrollTo(0, 0)
  }, [route])

  async function analyse(raw: string) {
    setBusy(true)
    setError(null)
    try {
      // Pipeline : texte brut -> redact() -> SEUL le texte masqué est transmis à l'explication.
      const { text: maskedText, findings } = redact(raw)
      const explanation = await explainer.explain(maskedText)
      withViewTransition(() => setResult({ maskedText, findings, explanation }))
      // Seule une entrée dérivée de l'explication (jamais le texte ni les findings) peut être stockée.
      if (saveIfConsented(consent, entryFromExplanation(explanation, now))) setHistory(loadHistory())
      setTimeout(() => {
        const el = resultRef.current
        if (!el) return
        el.focus({ preventScroll: true })
        if (typeof el.scrollIntoView === 'function') {
          const reduce = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
          el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
        }
      }, 0)
    } catch {
      setResult(null)
      setError('L’analyse a échoué. Réessayez ou contactez directement l’organisme qui vous écrit.')
    } finally {
      setBusy(false)
    }
  }

  function clearAll() {
    setResult(null)
    setError(null)
    setResetCount((n) => n + 1)
  }

  function toggleTheme() {
    const next: Theme = theme === 'night' ? 'dawn' : 'night'
    document.documentElement.dataset.theme = next // appliqué tout de suite, l'effet ne sert qu'à l'état initial
    setTheme(next)
  }

  const header = (
    <>
      <a className="skip-link" href="#contenu">Aller au contenu</a>
      <SiteHeader theme={theme} onToggleTheme={toggleTheme} legal={route !== '/'} />
    </>
  )

  const footer = (
    <footer className="site-footer">
      <div className="container footer">
        <Disclaimer variant="pied" />
        <div className="footer-row">
          <Logo />
          <nav aria-label="Informations légales" className="footer-nav">
            <a href="#/mentions-legales">Mentions légales</a>
            <a href="#/confidentialite">Confidentialité</a>
            <a href="#/cgu">CGU</a>
          </nav>
        </div>
        <p className="signature">Fait pour que personne ne reste seul face à un courrier.</p>
      </div>
    </footer>
  )

  if (route !== '/') {
    return (
      <ToastProvider>
        {header}
        <LegalPage route={route} />
        {footer}
      </ToastProvider>
    )
  }

  const stepNow = result ? 3 : busy ? 2 : 1
  const steps = ['Courrier', 'Explication', 'Réponse']

  const side = (
    <>
      <div className="privacy side-card">
        <label className="check">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>Garder cette analyse dans l’historique de ce navigateur</span>
        </label>
        <p className="hint">
          Décoché par défaut : rien n’est conservé. Cochez la case avant de lancer l’analyse. Seuls le résumé, la
          catégorie, la date limite, le montant et les étapes sont gardés, jamais le texte du courrier.
        </p>
      </div>
      <div className="side-card">
        <button type="button" className="btn btn-ghost" onClick={clearAll}>Effacer tout</button>
        <p className="hint">
          « Effacer tout » vide le texte, le résultat et la réponse à l’écran. Il ne supprime pas l’historique :
          utilisez « Supprimer » ou « Tout supprimer l’historique » dans la section Historique.
        </p>
      </div>
    </>
  )

  return (
    <ToastProvider>
      {header}
      <main id="contenu" tabIndex={-1}>
        <Hero onExample={() => importerRef.current?.loadExample('amende')} />
        <TrustBand />
        <HowItWorks />

        <section id="analyser" className="section atelier" aria-labelledby="titre-atelier">
          <div className="container">
            <p className="eyebrow">L’atelier</p>
            <h2 id="titre-atelier" className="section-title" tabIndex={-1}>Posez votre courrier sur la table</h2>
            <ol className="stepper" aria-label="Progression">
              {steps.map((label, i) => {
                const n = i + 1
                const state = n < stepNow ? 'done' : n === stepNow ? 'current' : 'todo'
                return (
                  <li key={label} className={`stepper-item is-${state}`} aria-current={state === 'current' ? 'step' : undefined}>
                    <span className="stepper-dot" aria-hidden="true">{n}</span>
                    <span>{label}</span>
                    {state === 'done' && <span className="visually-hidden"> (terminé)</span>}
                  </li>
                )
              })}
            </ol>
            <div className="panel glass">
              <Importer
                key={resetCount}
                ref={importerRef}
                extractor={extractor} disabled={busy}
                onText={(t) => void analyse(t)}
                onError={() => setResult(null)}
                side={side}
              />
            </div>
            {error && (
              <p role="alert" className="error">
                {error}
              </p>
            )}
          </div>
        </section>

        <div ref={resultRef} tabIndex={-1} className="result-wrap">
          {result && (
            <ResultView
              explanation={result.explanation}
              maskedText={result.maskedText}
              findings={result.findings}
              now={now}
            />
          )}
          {result && <ResponseEditor key={`${resetCount}-${result.maskedText}`} explanation={result.explanation} now={now} />}
        </div>

        <History
          entries={history}
          now={now}
          onDelete={(id) => setHistory(deleteEntry(id))}
          onClear={() => {
            clearHistory()
            setHistory([])
            document.getElementById('titre-atelier')?.focus()
          }}
        />
      </main>
      {footer}
    </ToastProvider>
  )
}
