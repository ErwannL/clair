import { useState } from 'react'
import { redact, TYPE_LABELS, type Finding } from './lib/redact'

interface Result {
  text: string
  findings: Finding[]
}

export function App() {
  const [input, setInput] = useState('')
  const [result, setResult] = useState<Result | null>(null)

  return (
    <main className="container">
      <header>
        <h1>CLAIR</h1>
        <p className="lead">
          Comprendre simplement vos courriers administratifs. Vos données sensibles sont masquées
          dans votre navigateur, avant tout envoi.
        </p>
      </header>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          setResult(redact(input))
        }}
      >
        <label htmlFor="courrier">Collez le texte de votre courrier</label>
        <textarea
          id="courrier"
          rows={10}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <button type="submit">Masquer les données sensibles</button>
      </form>

      {result && (
        <section aria-labelledby="titre-resultat" className="result">
          <h2 id="titre-resultat">Résultat</h2>
          <h3>Texte masqué</h3>
          <pre data-testid="texte-masque" tabIndex={0} aria-label="Texte masqué">
            {result.text}
          </pre>
          <h3>Éléments masqués ({result.findings.length})</h3>
          {result.findings.length === 0 ? (
            <p>Aucune donnée sensible détectée. Relisez tout de même le texte avant de continuer.</p>
          ) : (
            <ul data-testid="liste-masques">
              {result.findings.map((f) => (
                <li key={`${f.start}-${f.type}`}>
                  <strong>{TYPE_LABELS[f.type]}</strong> : <code>{f.original}</code>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  )
}
