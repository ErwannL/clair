import { useId, useState } from 'react'
import type { Explanation } from '../lib/explain'
import { availableTypes, generateResponse, RESPONSE_LABELS, type ResponseType } from '../lib/templates'
import { Dialog } from './Dialog'
import { useToast } from './Toasts'

interface Props {
  explanation: Explanation
  now?: Date
}

export function ResponseEditor({ explanation, now }: Props) {
  const types = availableTypes(explanation.categorie)
  const [type, setType] = useState<ResponseType>(types[0] ?? 'explications')
  const [generated, setGenerated] = useState(() => generateResponse(explanation, type, now))
  const [text, setText] = useState(generated)
  const [pending, setPending] = useState<ResponseType | null>(null)
  const notify = useToast()
  const selectId = useId()
  const areaId = useId()
  const edited = text !== generated

  function applyType(next: ResponseType) {
    const g = generateResponse(explanation, next, now)
    setType(next)
    setGenerated(g)
    setText(g)
  }

  function changeType(next: ResponseType) {
    if (next === type) return
    if (edited) {
      setPending(next) // confirmation par dialogue accessible
      return
    }
    applyType(next)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      notify('Texte copié dans le presse-papiers.')
    } catch {
      notify('Copie impossible : sélectionnez le texte et copiez-le manuellement.')
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'reponse-courrier.txt'
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
    notify('Fichier reponse-courrier.txt téléchargé.')
  }

  return (
    <section aria-labelledby="titre-reponse" className="response section-tight">
      <div className="container">
        <p className="eyebrow">Et maintenant</p>
        <h2 id="titre-reponse" className="section-title">Modèle de réponse</h2>
        <div className="sheet-tools">
          <div className="select-wrap">
            <label htmlFor={selectId}>Type de réponse</label>
            <select id={selectId} value={type} onChange={(e) => changeType(e.target.value as ResponseType)}>
              {types.map((t) => (
                <option key={t} value={t}>
                  {RESPONSE_LABELS[t]}
                </option>
              ))}
            </select>
          </div>
          <div className="actions">
            <button type="button" className="btn btn-primary" onClick={() => void copy()}>Copier</button>
            <button type="button" className="btn btn-ghost" onClick={download}>Télécharger (.txt)</button>
          </div>
        </div>
        <div className="sheet">
          <label htmlFor={areaId} className="sheet-label">Votre lettre (modifiable)</label>
          <textarea id={areaId} rows={22} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
        </div>
        <p className="hint">
          Les champs entre crochets, par exemple [Votre nom], sont à compléter par vous : CLAIR n’y met aucune donnée
          de votre courrier.
        </p>
        <p className="hint">
          Modèle indicatif à adapter ; vérifiez les délais et l’adresse d’envoi (lettre recommandée avec AR conseillée
          pour une contestation).
        </p>
      </div>
      <Dialog
        open={pending !== null}
        title="Remplacer votre lettre ?"
        confirmLabel="Remplacer la lettre"
        cancelLabel="Garder ma lettre"
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) applyType(pending)
          setPending(null)
        }}
      >
        Changer de type remplacera vos modifications par un nouveau modèle. Continuer ?
      </Dialog>
    </section>
  )
}
