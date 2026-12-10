import { useId, useImperativeHandle, useRef, useState, type DragEvent, type ReactNode, type Ref } from 'react'
import { errorMessage, type TextExtractor } from '../lib/extract'
import { FIXTURES } from '../fixtures'

export interface ImporterHandle {
  /** Charge un exemple fictif et lance l'analyse. */
  loadExample: (id: string) => void
}

interface Props {
  extractor: TextExtractor
  disabled?: boolean
  onText: (text: string) => void
  /** Appelé quand l'import d'un fichier échoue (le résultat précédent doit être effacé). */
  onError?: () => void
  /** Contenu de la colonne latérale (consentement, effacement). */
  side?: ReactNode
  ref?: Ref<ImporterHandle>
}

export function Importer({ extractor, disabled = false, onText, onError, side, ref }: Props) {
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const [example, setExample] = useState(FIXTURES[0]?.id ?? '')
  const fileRef = useRef<HTMLInputElement>(null)
  const exampleId = useId()
  const busy = progress !== null

  async function handleFile(file: File) {
    setError(null)
    setNotice(null)
    setProgress(0)
    try {
      const extracted = await extractor.extract(file, setProgress, setNotice)
      setText(extracted)
      onText(extracted)
    } catch (err) {
      setError(errorMessage(err))
      onError?.()
    } finally {
      setProgress(null)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault()
    setDragging(false)
    const file = e.dataTransfer.files[0]
    if (file && !busy && !disabled) void handleFile(file)
  }

  function runExample(id: string) {
    const f = FIXTURES.find((x) => x.id === id)
    if (!f) return
    setError(null)
    setNotice(null)
    setExample(id)
    setText(f.texte)
    onText(f.texte)
  }

  useImperativeHandle(ref, () => ({ loadExample: runExample }))

  return (
    <div className="importer">
      <div className="importer-main">
        <h3 id="titre-import" className="panel-title">Votre courrier</h3>
        <div
          className={`dropzone${dragging ? ' dragging' : ''}`}
          onDragOver={(e) => {
            e.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          data-testid="dropzone"
        >
          <svg className="dz-border" aria-hidden="true" focusable="false">
            <rect x="1" y="1" width="100%" height="100%" rx="19" ry="19" />
          </svg>
          <svg className="dz-icon" viewBox="0 0 48 48" width="44" height="44" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 8h14l8 8v24H14z" />
            <path d="M28 8v8h8" />
            <path d="M25 34V24m-5 5l5-5 5 5" />
          </svg>
          <p className="dz-title">Glissez-déposez ici un PDF ou une photo</p>
          <p className="hint">JPG, PNG, WEBP ou PDF, 10 Mo maximum. Le fichier est lu dans votre navigateur et n’est envoyé nulle part.</p>
          <input
            ref={fileRef}
            id="fichier"
            type="file"
            className="visually-hidden"
            tabIndex={-1}
            aria-label="Fichier du courrier"
            accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
            disabled={busy || disabled}
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) void handleFile(file)
            }}
          />
          <button type="button" className="btn btn-ghost file-button" disabled={busy || disabled} onClick={() => fileRef.current?.click()}>
            Choisir un fichier
          </button>
        </div>

        {busy && (
          <div className="progress" role="status">
            <label htmlFor="progression">Lecture du fichier en cours…</label>
            <progress id="progression" max={100} value={Math.round(progress * 100)}>
              {Math.round(progress * 100)} %
            </progress>
          </div>
        )}
        {notice && (
          <p role="status" className="notice" data-testid="notice-import">
            {notice}
          </p>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}

        <form
          className="paste"
          onSubmit={(e) => {
            e.preventDefault()
            if (text.trim()) onText(text)
          }}
        >
          <label htmlFor="courrier">Collez le texte de votre courrier</label>
          <textarea id="courrier" rows={9} value={text} onChange={(e) => setText(e.target.value)} />
          <button type="submit" className="btn btn-primary" disabled={disabled || busy || text.trim() === ''}>
            Analyser le courrier
          </button>
        </form>
      </div>

      <div className="importer-side">
        <div className="examples side-card">
          <label htmlFor={exampleId}>Exemple fictif</label>
          <select id={exampleId} value={example} onChange={(e) => setExample(e.target.value)}>
            {FIXTURES.map((f) => (
              <option key={f.id} value={f.id}>
                {f.titre}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-ghost" onClick={() => runExample(example)} disabled={disabled || busy}>
            Essayer avec un exemple fictif
          </button>
        </div>
        {side}
      </div>
    </div>
  )
}
