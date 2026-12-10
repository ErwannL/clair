import type { Explanation } from '../lib/explain'
import { TYPE_LABELS, type Finding } from '../lib/redact'
import { downloadFile } from '../lib/download'
import { buildIcs, icsFilename } from '../lib/ics'
import { CategoryBadge } from './CategoryBadge'
import { Disclaimer } from './Disclaimer'

export function daysUntil(iso: string, now: Date): number {
  const [y, m, d] = iso.split('-').map(Number)
  const target = Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1)
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((target - today) / 86_400_000)
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y ?? 0, (m ?? 1) - 1, d ?? 1)).toLocaleDateString('fr-FR', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  })
}

function remaining(days: number): string {
  if (days < 0) return `Date dépassée depuis ${-days} jour${-days > 1 ? 's' : ''}`
  if (days === 0) return 'C’est aujourd’hui'
  if (days === 1) return 'Il reste 1 jour'
  return `Il reste ${days} jours`
}

interface Props {
  explanation: Explanation
  maskedText: string
  findings: Finding[]
  now?: Date
}

export function ResultView({ explanation: e, maskedText, findings, now = new Date() }: Props) {
  const days = e.dateLimite ? daysUntil(e.dateLimite.iso, now) : null
  return (
    <section aria-labelledby="titre-resultat" className="result">
      <h2 id="titre-resultat">2. Ce que dit votre courrier</h2>
      <Disclaimer variant="resultat" />

      <p className="meta">
        Type de courrier : <CategoryBadge categorie={e.categorie} /> · Confiance : <strong>{e.confiance}</strong>
      </p>
      {e.confiance === 'basse' && (
        <p className="warning">
          Nous ne sommes pas sûrs de notre lecture. Vérifiez auprès de l’organisme qui vous écrit.
        </p>
      )}
      <p data-testid="resume">{e.resume}</p>

      <div className="cards">
        <article className="card" aria-labelledby="c-qui">
          <h3 id="c-qui">Qui vous écrit</h3>
          <p>{e.expediteur}</p>
        </article>

        <article className="card" aria-labelledby="c-demande">
          <h3 id="c-demande">Ce qu’on vous demande</h3>
          <p>{e.demande}</p>
          {e.montant && <p>Montant mentionné : <strong>{e.montant.texte}</strong></p>}
        </article>

        <article className={`card deadline${days !== null && days < 0 ? ' overdue' : ''}`} aria-labelledby="c-date" data-testid="carte-date">
          <h3 id="c-date">Date limite</h3>
          {e.dateLimite && days !== null ? (
            <>
              <p className="big">{formatDate(e.dateLimite.iso)}</p>
              <p><strong>{remaining(days)}</strong></p>
              <p className="hint">Extrait du courrier : « {e.dateLimite.source} »</p>
              <button
                type="button" className="secondary"
                onClick={() => {
                  if (!e.dateLimite) return
                  downloadFile(icsFilename(e.categorie, e.dateLimite.iso), buildIcs({
                    categorie: e.categorie, dateLimiteIso: e.dateLimite.iso, etapes: e.etapes, now,
                  }), 'text/calendar;charset=utf-8')
                }}
              >
                Ajouter un rappel à mon agenda (.ics)
              </button>
            </>
          ) : (
            <p>Aucune date limite n’a été repérée. Relisez le courrier pour être sûr.</p>
          )}
        </article>

        <article className="card" aria-labelledby="c-cons">
          <h3 id="c-cons">Si vous ne faites rien</h3>
          <p>{e.consequences}</p>
        </article>

        <article className="card wide" aria-labelledby="c-etapes">
          <h3 id="c-etapes">Étapes à suivre</h3>
          <ol>
            {e.etapes.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </article>
      </div>

      <section aria-labelledby="titre-masques" className="masked">
        <h3 id="titre-masques">Ce qui a été masqué avant l’analyse ({findings.length})</h3>
        {findings.length === 0 ? (
          <p>Aucune donnée sensible détectée. Relisez tout de même le texte avant de continuer.</p>
        ) : (
          <ul data-testid="liste-masques">
            {findings.map((f) => (
              <li key={`${f.start}-${f.type}`}>
                <strong>{TYPE_LABELS[f.type]}</strong> : <code>{f.original}</code>
              </li>
            ))}
          </ul>
        )}
        <details open>
          <summary>Texte réellement analysé (masqué)</summary>
          <pre data-testid="texte-masque" tabIndex={0} aria-label="Texte masqué">
            {maskedText}
          </pre>
        </details>
      </section>
    </section>
  )
}
