import { useId, useState } from 'react'
import type { Explanation } from '../lib/explain'
import { availableTypes, generateResponse, RESPONSE_LABELS, type ResponseType } from '../lib/templates'

interface Props {
  explanation: Explanation
  now?: Date
}

export function ResponseEditor({ explanation, now }: Props) {
  const types = availableTypes(explanation.categorie)
  const [type, setType] = useState<ResponseType>(types[0] ?? 'explications')
  const [generated, setGenerated] = useState(() => generateResponse(explanation, type, now))
  const [text, setText] = useState(generated)
  const [status, setStatus] = useState('')
  const selectId = useId()
  const areaId = useId()
  const edited = text !== generated

  function changeType(next: ResponseType) {
    if (next === type) return
    if (edited && !window.confirm('Changer de type remplacera vos modifications par un nouveau modèle. Continuer ?')) {
      return
    }
    const g = generateResponse(explanation, next, now)
    setType(next)
    setGenerated(g)
    setText(g)
    setStatus('')
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setStatus('Texte copié dans le presse-papiers.')
    } catch {
      setStatus('Copie impossible : sélectionnez le texte et copiez-le manuellement.')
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
    setStatus('Fichier reponse-courrier.txt téléchargé.')
  }

  return (
    <section aria-labelledby="titre-reponse" className="response">
      <h2 id="titre-reponse">3. Modèle de réponse</h2>
      <label htmlFor={selectId}>Type de réponse</label>
      <select id={selectId} value={type} onChange={(e) => changeType(e.target.value as ResponseType)}>
        {types.map((t) => (
          <option key={t} value={t}>
            {RESPONSE_LABELS[t]}
          </option>
        ))}
      </select>

      <label htmlFor={areaId} className="spaced">Votre lettre (modifiable)</label>
      <textarea id={areaId} rows={22} spellCheck={false} value={text} onChange={(e) => setText(e.target.value)} />
      <p className="hint">
        Les champs entre crochets, par exemple [Votre nom], sont à compléter par vous : CLAIR n’y met aucune donnée
        de votre courrier.
      </p>
      <div className="actions">
        <button type="button" onClick={() => void copy()}>Copier</button>
        <button type="button" className="secondary" onClick={download}>Télécharger (.txt)</button>
      </div>
      <p role="status" className="hint">{status}</p>
      <p className="hint">
        Modèle indicatif à adapter ; vérifiez les délais et l’adresse d’envoi (lettre recommandée avec AR conseillée
        pour une contestation).
      </p>
    </section>
  )
}
