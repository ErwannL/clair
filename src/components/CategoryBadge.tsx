import { CATEGORY_COLORS, CATEGORY_LABELS } from '../lib/categories'
import type { Categorie } from '../lib/explain'

export function CategoryBadge({ categorie }: { categorie: Categorie }) {
  const { fg, bg } = CATEGORY_COLORS[categorie]
  return (
    <span className="badge" data-testid="badge-categorie" data-categorie={categorie} style={{ color: fg, backgroundColor: bg, borderColor: fg }}>
      {CATEGORY_LABELS[categorie]}
    </span>
  )
}
