import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

/*
 * ✏️ Les six soupes à la tomate. Les trois premières sont ses « petites variations » du 12 octobre
 * (« la classique, celle á l’ancienne, façon gratinée »), les autres viennent aussi de vos messages.
 */
const SOUPS = [
  { name: 'Classique', color: '#e94f6a' },
  { name: 'À l’ancienne', color: '#f2b134' },
  { name: 'Façon gratinée', color: '#3fa7d6' },
  { name: 'Que tomate', color: '#8bc34a' },
  { name: 'Tomates confites', color: '#b46fd6' },
  { name: 'Légume du soleil', color: '#ff8a3d' },
]
/** Temps laissé pour voir deux boîtes différentes avant qu'elles se retournent. */
const PEEK = 900

function shuffledCards(): number[] {
  const cards = SOUPS.flatMap((_, index) => [index, index])
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[cards[i], cards[j]] = [cards[j], cards[i]]
  }
  return cards
}

/** Les soupes de Warhol : un memory de boîtes de soupe à la tomate, façon pop art. */
export function SoupGame({ onWin }: { onWin: () => void }) {
  const cards = useMemo(shuffledCards, [])
  const [up, setUp] = useState<number[]>([])
  const [matched, setMatched] = useState<ReadonlySet<number>>(() => new Set())
  const timer = useRef<number | undefined>(undefined)
  const done = matched.size === SOUPS.length

  useEffect(() => () => window.clearTimeout(timer.current), [])

  useEffect(() => {
    if (!done) return
    const win = window.setTimeout(onWin, 900)
    return () => window.clearTimeout(win)
  }, [done, onWin])

  const flip = (index: number) => {
    if (up.length >= 2 || up.includes(index) || matched.has(cards[index])) return
    const next = [...up, index]
    setUp(next)
    if (next.length < 2) return
    const [a, b] = next
    if (cards[a] === cards[b]) {
      setMatched((set) => new Set(set).add(cards[a]))
      setUp([])
    } else {
      timer.current = window.setTimeout(() => setUp([]), PEEK)
    }
  }

  return (
    <div className="soup" data-done={done}>
      <div className="soup__grid">
        {cards.map((soup, index) => {
          const shown = up.includes(index) || matched.has(soup)
          return (
            <button
              key={index}
              type="button"
              className="soup__card"
              data-shown={shown}
              data-matched={matched.has(soup)}
              style={{ '--pop': SOUPS[soup].color } as CSSProperties}
              aria-label={shown ? `Soupe ${SOUPS[soup].name}` : 'Boîte retournée'}
              onClick={() => flip(index)}
            >
              {shown ? (
                <span className="soup__can" aria-hidden="true">
                  <span className="soup__brand">Soupe</span>
                  <span className="soup__kind">tomate</span>
                  <span className="soup__name">{SOUPS[soup].name}</span>
                </span>
              ) : (
                <span className="soup__back" aria-hidden="true">
                  🥫
                </span>
              )}
            </button>
          )
        })}
      </div>
      <p className="soup__hint">
        {done ? 'Toutes les soupes sont rangées.' : `${matched.size} / ${SOUPS.length} paires`}
      </p>
    </div>
  )
}
