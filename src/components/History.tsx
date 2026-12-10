import { useState } from 'react'
import { CATEGORY_LABELS, CATEGORY_ORDER } from '../lib/categories'
import type { Categorie } from '../lib/explain'
import { downloadFile } from '../lib/download'
import { buildIcs, icsFilename } from '../lib/ics'
import { countByCategory, sortByDeadline, type HistoryEntry } from '../lib/storage'
import { CategoryBadge } from './CategoryBadge'
import { Dialog } from './Dialog'
import { useToast } from './Toasts'
import { daysUntil, formatDate } from './ResultView'

interface Props {
  entries: HistoryEntry[]
  onDelete: (id: string) => void
  onClear: () => void
  now?: Date
}

export function History({ entries, onDelete, onClear, now = new Date() }: Props) {
  const [filter, setFilter] = useState<Categorie | 'all'>('all')
  const [confirmClear, setConfirmClear] = useState(false)
  const notify = useToast()
  if (entries.length === 0) return null

  const counts = countByCategory(entries)
  const visible = sortByDeadline(entries).filter((e) => filter === 'all' || e.categorie === filter)

  return (
    <section aria-labelledby="titre-historique" className="history section-tight" data-testid="historique">
      <div className="container">
      <p className="eyebrow">Gardé sur cet appareil</p>
      <h2 id="titre-historique" className="section-title">Historique</h2>
      <p className="hint">
        Conservé uniquement dans ce navigateur, car vous l’avez demandé. Il ne contient jamais le texte de vos
        courriers : seulement le résumé, la date limite, le montant et les étapes.
      </p>

      <div role="group" aria-label="Filtrer par catégorie" className="filters">
        <button type="button" className="chip" aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>
          Toutes ({entries.length})
        </button>
        {CATEGORY_ORDER.map((c) => (
          <button key={c} type="button" className="chip" aria-pressed={filter === c} onClick={() => setFilter(c)}>
            {CATEGORY_LABELS[c]} ({counts[c]})
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <p>Aucune analyse dans cette catégorie.</p>
      ) : (
        <ul className="history-list">
          {visible.map((e) => {
            const days = e.dateLimite ? daysUntil(e.dateLimite, now) : null
            const label = `${CATEGORY_LABELS[e.categorie]}${e.dateLimite ? `, date limite ${formatDate(e.dateLimite)}` : ''}`
            return (
              <li key={e.id} className="history-item glass" data-testid="entree-historique">
                <p>
                  <CategoryBadge categorie={e.categorie} /> <strong>{e.expediteur}</strong>
                </p>
                <p>{e.resume}</p>
                <p>
                  {e.dateLimite && days !== null ? (
                    <>
                      Date limite : <strong>{formatDate(e.dateLimite)}</strong>
                      {days < 0 ? ' (dépassée)' : days === 0 ? ' (aujourd’hui)' : ` (dans ${days} jour${days > 1 ? 's' : ''})`}
                    </>
                  ) : (
                    'Pas de date limite repérée'
                  )}
                  {e.montant !== null && <> · Montant : {e.montant.toLocaleString('fr-FR')} €</>}
                </p>
                <details>
                  <summary>Étapes à suivre</summary>
                  <ol className="mini-steps">{e.etapes.map((s) => <li key={s}>{s}</li>)}</ol>
                </details>
                <p className="hint">Analysé le {formatDate(e.analyseLe)}</p>
                <div className="actions">
                  {e.dateLimite && (
                    <button
                      type="button" className="btn btn-ghost" aria-label={`Exporter le rappel .ics : ${label}`}
                      onClick={() => {
                        if (!e.dateLimite) return
                        downloadFile(icsFilename(e.categorie, e.dateLimite), buildIcs({
                          categorie: e.categorie, dateLimiteIso: e.dateLimite, etapes: e.etapes,
                        }), 'text/calendar;charset=utf-8')
                        notify('Rappel .ics téléchargé.')
                      }}
                    >
                      Exporter le rappel (.ics)
                    </button>
                  )}
                  <button type="button" className="btn btn-ghost" aria-label={`Supprimer : ${label}`} onClick={() => { onDelete(e.id); notify('Entrée supprimée de l’historique.') }}>
                    Supprimer
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      <button type="button" className="btn btn-ghost" onClick={() => setConfirmClear(true)}>
        Tout supprimer l’historique
      </button>
      </div>
      <Dialog
        open={confirmClear}
        title="Supprimer tout l’historique ?"
        confirmLabel="Tout supprimer"
        danger
        onCancel={() => setConfirmClear(false)}
        onConfirm={() => {
          setConfirmClear(false)
          setFilter('all')
          onClear()
          notify('Historique supprimé.')
        }}
      >
        Les {entries.length} analyse{entries.length > 1 ? 's' : ''} gardée{entries.length > 1 ? 's' : ''} dans ce navigateur seront effacées. Cette action est définitive.
      </Dialog>
    </section>
  )
}
