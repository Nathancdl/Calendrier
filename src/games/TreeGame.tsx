import { useEffect, useMemo, useState } from 'react'
import { GIFTS } from '../gifts'
import { formatDay } from '../time'

const TOTAL = 24
/** Avant la première boule, puis entre deux boules, en millisecondes. */
const FIRST_DELAY = 900
const STEP_DELAY = 2200
/** Temps laissé à l'étoile pour s'allumer avant la suite. */
const STAR_DELAY = 1600

/* Les 24 crochets, rangée par rangée, en pourcentage du cadre (x = gauche, y = haut). Le 1er en haut, le 24 en bas à droite. */
const ROWS: Array<{ y: number; xs: number[] }> = [
  { y: 22, xs: [50] },
  { y: 33, xs: [43.5, 56.5] },
  { y: 44, xs: [37.5, 50, 62.5] },
  { y: 54.5, xs: [33, 50, 67] },
  { y: 65, xs: [24.5, 41.5, 58.5, 75.5] },
  { y: 76, xs: [20, 35, 50, 65, 80] },
  { y: 87, xs: [12.5, 27.5, 42.5, 57.5, 72.5, 87.5] },
]
const HOOKS = ROWS.flatMap((row) => row.xs.map((x) => ({ x, y: row.y })))

/**
 * Le récap du mois : les 24 souvenirs s'accrochent tout seuls, un par un et dans l'ordre,
 * avec leur date et leur titre. Quand le dernier est posé, l'étoile s'allume.
 */
export function TreeGame({ onWin, done = false }: { onWin: () => void; done?: boolean }) {
  const ornaments = useMemo(
    () =>
      Array.from({ length: TOTAL }, (_, index) => {
        const day = index + 1
        const source = GIFTS.find((candidate) => candidate.day === day)
        return { day, emoji: source?.emoji ?? '🎁', title: source?.title ?? 'Surprise' }
      }),
    [],
  )
  /** Nombre de boules déjà accrochées. */
  // Déjà vu (au moment du suspense) : le sapin revient complet, sans rejouer le récap.
  const [count, setCount] = useState(done ? TOTAL : 0)
  const complete = count >= TOTAL
  const last = count > 0 ? ornaments[count - 1] : undefined

  useEffect(() => {
    if (complete) {
      if (done) return
      const star = window.setTimeout(onWin, STAR_DELAY)
      return () => window.clearTimeout(star)
    }
    const next = window.setTimeout(() => setCount((value) => value + 1), count === 0 ? FIRST_DELAY : STEP_DELAY)
    return () => window.clearTimeout(next)
  }, [count, complete, done, onWin])

  return (
    <>
      <div className="tree" data-lit={complete}>
        <svg className="tree__fir" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <rect x="45" y="91" width="10" height="7" fill="#6b4226" />
          <polygon points="50,34 97,92 3,92" fill="#1b4a3d" />
          <polygon points="50,22 86,69 14,69" fill="#215a49" />
          <polygon points="50,9 73,45 27,45" fill="#286a55" />
        </svg>
        <span className="tree__star" aria-hidden="true">
          ★
        </span>
        <p className="tree__count" aria-hidden="true">
          {count} / {TOTAL}
        </p>
        {HOOKS.map((hook, index) => {
          const ornament = index < count ? ornaments[index] : undefined
          return (
            <span
              key={index}
              className="tree__hook"
              style={{ left: `${hook.x}%`, top: `${hook.y}%` }}
              data-filled={Boolean(ornament)}
              aria-hidden="true"
            >
              {ornament?.emoji}
            </span>
          )
        })}
        {/* La date et le titre au milieu du sapin : visibles même sur un écran pas très haut. */}
        <div className="tree__caption" aria-live="polite">
          {last ? (
            <p key={last.day} className="tree__caption-text">
              <span className="tree__caption-day">
                {last.emoji} {formatDay(last.day)}
              </span>
              <span className="tree__caption-title">{last.title}</span>
            </p>
          ) : (
            <p className="tree__caption-text">
              <span className="tree__caption-title">Ton mois de décembre…</span>
            </p>
          )}
        </div>
      </div>
    </>
  )
}
