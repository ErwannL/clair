import { useRef, useState } from 'react'
import { Disclaimer } from './components/Disclaimer'
import { Importer } from './components/Importer'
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
  const route = useRoute()
  const resultRef = useRef<HTMLDivElement>(null)

  async function analyse(raw: string) {
    setBusy(true)
    setError(null)
    try {
      // Pipeline : texte brut -> redact() -> SEUL le texte masqué est transmis à l'explication.
      const { text: maskedText, findings } = redact(raw)
      const explanation = await explainer.explain(maskedText)
      setResult({ maskedText, findings, explanation })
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

  const footer = (
    <footer className="container footer">
      <Disclaimer variant="pied" />
      <nav aria-label="Informations légales" className="footer-nav">
        <a href="#/mentions-legales">Mentions légales</a>
        <a href="#/confidentialite">Confidentialité</a>
        <a href="#/cgu">CGU</a>
      </nav>
    </footer>
  )

  if (route !== '/') {
    return (
      <>
        <LegalPage route={route} />
        {footer}
      </>
    )
  }

  return (
    <>
      <main className="container">
        <header>
          <h1>CLAIR</h1>
          <p className="lead">
            Comprendre simplement vos courriers administratifs. Vos données sensibles sont masquées
            dans votre navigateur, avant toute analyse. Rien n’est envoyé sur internet.
          </p>
        </header>

        <Importer
          key={resetCount}
          extractor={extractor} disabled={busy}
          onText={(t) => void analyse(t)}
          onError={() => setResult(null)}
        />

        <div className="privacy">
          <label className="check">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
            Garder cette analyse dans l’historique de ce navigateur
          </label>
          <p className="hint">
            Décoché par défaut : rien n’est conservé. Cochez la case avant de lancer l’analyse. Seuls le résumé, la
            catégorie, la date limite, le montant et les étapes sont gardés, jamais le texte du courrier.
          </p>
          <button type="button" className="secondary" onClick={clearAll}>Effacer tout</button>
          <p className="hint">
            « Effacer tout » vide le texte, le résultat et la réponse à l’écran. Il ne supprime pas l’historique :
            utilisez « Supprimer » ou « Tout supprimer l’historique » dans la section Historique.
          </p>
        </div>

        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}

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
          onClear={() => { clearHistory(); setHistory([]) }}
        />
      </main>
      {footer}
    </>
  )
}
