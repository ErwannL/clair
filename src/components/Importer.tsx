import { useId, useRef, useState, type DragEvent } from 'react'
import { errorMessage, type TextExtractor } from '../lib/extract'
import { FIXTURES } from '../fixtures'

interface Props {
  extractor: TextExtractor
  disabled?: boolean
  onText: (text: string) => void
  /** Appelé quand l'import d'un fichier échoue (le résultat précédent doit être effacé). */
  onError?: () => void
}

export function Importer({ extractor, disabled = false, onText, onError }: Props) {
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

  function loadExample() {
    const f = FIXTURES.find((x) => x.id === example)
    if (!f) return
    setError(null)
    setText(f.texte)
    onText(f.texte)
  }

  return (
    <section aria-labelledby="titre-import" className="importer">
      <h2 id="titre-import">1. Votre courrier</h2>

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
        <p>Glissez-déposez ici un PDF ou une photo (JPG, PNG, WEBP, 10 Mo maximum).</p>
        <input
          ref={fileRef}
          id="fichier"
          type="file"
          className="visually-hidden"
          tabIndex={-1}
          accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
          disabled={busy || disabled}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void handleFile(file)
          }}
        />
        <label htmlFor="fichier" className="button file-button" tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              fileRef.current?.click()
            }
          }}
        >
          Choisir un fichier
        </label>
        <p className="hint">Le fichier est lu dans votre navigateur. Il n’est envoyé nulle part.</p>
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
        <p role="status" className="hint" data-testid="notice-import">
          {notice}
        </p>
      )}

      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim()) onText(text)
        }}
      >
        <label htmlFor="courrier">Collez le texte de votre courrier</label>
        <textarea id="courrier" rows={10} value={text} onChange={(e) => setText(e.target.value)} />
        <button type="submit" disabled={disabled || busy || text.trim() === ''}>
          Analyser le courrier
        </button>
      </form>

      <div className="examples">
        <label htmlFor={exampleId}>Exemple fictif</label>
        <select id={exampleId} value={example} onChange={(e) => setExample(e.target.value)}>
          {FIXTURES.map((f) => (
            <option key={f.id} value={f.id}>
              {f.titre}
            </option>
          ))}
        </select>
        <button type="button" className="secondary" onClick={loadExample} disabled={disabled || busy}>
          Essayer avec un exemple fictif
        </button>
      </div>
    </section>
  )
}
