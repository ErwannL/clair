import type { Explanation } from '../lib/explain'
import { TYPE_LABELS, type Finding } from '../lib/redact'
import { downloadFile } from '../lib/download'
import { buildIcs, icsFilename } from '../lib/ics'
import { useToast } from './Toasts'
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

const RING_R = 52
const RING_C = 2 * Math.PI * RING_R
const RING_SPAN_DAYS = 30

function CountdownRing({ days }: { days: number }) {
  const ratio = days < 0 ? 1 : Math.min(1, Math.max(0.04, days / RING_SPAN_DAYS))
  const tone = days < 0 ? 'over' : days < 7 ? 'soon' : 'ok'
  return (
    <div className={`ring ring-${tone}`} aria-hidden="true">
      <svg viewBox="0 0 120 120" width="132" height="132">
        <circle cx="60" cy="60" r={RING_R} className="ring-track" />
        <circle
          cx="60" cy="60" r={RING_R} className="ring-value"
          strokeDasharray={RING_C} strokeDashoffset={RING_C * (1 - ratio)}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <div className="ring-label">
        <span className="ring-num">{days < 0 ? '!' : days}</span>
        <span className="ring-unit">{days < 0 ? 'dépassée' : days <= 1 ? 'jour' : 'jours'}</span>
      </div>
    </div>
  )
}

const MARKER = /(\[[^\]\n]*MASQU[ÉE]E?\])/g

function MaskedText({ text }: { text: string }) {
  return (
    <>
      {text.split(MARKER).map((part, i) =>
        i % 2 === 1 ? <mark key={i} className="redacted">{part}</mark> : part,
      )}
    </>
  )
}

export function ResultView({ explanation: e, maskedText, findings, now = new Date() }: Props) {
  const notify = useToast()
  const days = e.dateLimite ? daysUntil(e.dateLimite.iso, now) : null
  return (
    <section aria-labelledby="titre-resultat" className="result section-tight">
      <div className="container">
        <p className="eyebrow">Le courrier, à la lumière</p>
        <h2 id="titre-resultat" className="section-title">Ce que dit votre courrier</h2>
        <Disclaimer variant="resultat" />
        <div className="result-head">
          <p className="meta">
            Type de courrier : <CategoryBadge categorie={e.categorie} /> · Confiance : <strong>{e.confiance}</strong>
          </p>
          {e.confiance === 'basse' && (
            <p className="warning">
              Nous ne sommes pas sûrs de notre lecture. Vérifiez auprès de l’organisme qui vous écrit.
            </p>
          )}
          <p className="resume" data-testid="resume">{e.resume}</p>
        </div>
        <div className="bento">
          <article className={`tile tile-deadline glass${days !== null && days < 0 ? ' overdue' : ''}`} aria-labelledby="c-date" data-testid="carte-date">
            <h3 id="c-date" className="tile-title">Date limite</h3>
            {e.dateLimite && days !== null ? (
              <>
                <div className="deadline-row">
                  <CountdownRing days={days} />
                  <div>
                    <p className="big">{formatDate(e.dateLimite.iso)}</p>
                    <p className="remaining"><strong>{remaining(days)}</strong></p>
                  </div>
                </div>
                <p className="hint">Extrait du courrier : « {e.dateLimite.source} »</p>
                <button
                  type="button" className="btn btn-primary"
                  onClick={() => {
                    if (!e.dateLimite) return
                    downloadFile(icsFilename(e.categorie, e.dateLimite.iso), buildIcs({
                      categorie: e.categorie, dateLimiteIso: e.dateLimite.iso, etapes: e.etapes, now,
                    }), 'text/calendar;charset=utf-8')
                    notify('Rappel .ics téléchargé : ouvrez-le pour l’ajouter à votre agenda.')
                  }}
                >
                  Ajouter un rappel à mon agenda (.ics)
                </button>
              </>
            ) : (
              <p>Aucune date limite n’a été repérée. Relisez le courrier pour être sûr.</p>
            )}
          </article>
          <article className="tile tile-who glass" aria-labelledby="c-qui">
            <h3 id="c-qui" className="tile-title">Qui vous écrit</h3>
            <p className="tile-strong">{e.expediteur}</p>
          </article>
          <article className="tile tile-ask glass" aria-labelledby="c-demande">
            <h3 id="c-demande" className="tile-title">Ce qu’on vous demande</h3>
            <p>{e.demande}</p>
            {e.montant && <p>Montant mentionné : <strong className="amount">{e.montant.texte}</strong></p>}
          </article>
          <article className="tile tile-cons glass" aria-labelledby="c-cons">
            <h3 id="c-cons" className="tile-title">Si vous ne faites rien</h3>
            <p>{e.consequences}</p>
          </article>
          <article className="tile tile-steps glass" aria-labelledby="c-etapes">
            <h3 id="c-etapes" className="tile-title">Étapes à suivre</h3>
            <ol className="timeline">
              {e.etapes.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </article>
          <section aria-labelledby="titre-masques" className="tile tile-masked glass masked">
            <h3 id="titre-masques" className="tile-title">Ce qui a été masqué avant l’analyse ({findings.length})</h3>
            {findings.length === 0 ? (
              <p>Aucune donnée sensible détectée. Relisez tout de même le texte avant de continuer.</p>
            ) : (
              <ul data-testid="liste-masques" className="masked-list">
                {findings.map((f) => (
                  <li key={`${f.start}-${f.type}`}>
                    <strong>{TYPE_LABELS[f.type]}</strong> : <code>{f.original}</code>
                    <span className="bar" aria-hidden="true">MASQUÉ</span>
                  </li>
                ))}
              </ul>
            )}
            <details open className="masked-details">
              <summary>Texte réellement analysé (masqué)</summary>
              <pre className="paper-pre" data-testid="texte-masque" tabIndex={0} aria-label="Texte masqué">
                <MaskedText text={maskedText} />
              </pre>
            </details>
          </section>
        </div>
      </div>
    </section>
  )
}
