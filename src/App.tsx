import { useRef, useState } from 'react'
import { Disclaimer } from './components/Disclaimer'
import { Importer } from './components/Importer'
import { ResultView } from './components/ResultView'
import { extractor as defaultExtractor, type TextExtractor } from './lib/extract'
import { ruleExplainer, type Explainer, type Explanation } from './lib/explain'
import { redact, type Finding } from './lib/redact'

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
  const resultRef = useRef<HTMLDivElement>(null)

  async function analyse(raw: string) {
    setBusy(true)
    setError(null)
    try {
      // Pipeline : texte brut -> redact() -> SEUL le texte masqué est transmis à l'explication.
      const { text: maskedText, findings } = redact(raw)
      const explanation = await explainer.explain(maskedText)
      setResult({ maskedText, findings, explanation })
      setTimeout(() => resultRef.current?.focus(), 0)
    } catch {
      setError('L’analyse a échoué. Réessayez ou contactez directement l’organisme qui vous écrit.')
    } finally {
      setBusy(false)
    }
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

        <Importer extractor={extractor} disabled={busy} onText={(t) => void analyse(t)} />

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
        </div>
      </main>
      <footer className="container footer">
        <Disclaimer variant="pied" />
      </footer>
    </>
  )
}
