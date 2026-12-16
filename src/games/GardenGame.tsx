import { useEffect, useRef, useState } from 'react'

/** Durée à tenir, en secondes. */
const DURATION = 15
/** Ce qu'apporte un arrosage, sur 100. */
const WATER = 34
/** Les fleurs, avec la vitesse à laquelle elles sèchent (sur 100, par seconde) et leur eau de départ. */
const FLOWERS = [
  { emoji: '🌷', thirst: 9, start: 80 },
  { emoji: '🌻', thirst: 12, start: 64 },
  { emoji: '🌹', thirst: 7.5, start: 92 },
  { emoji: '🌼', thirst: 10.5, start: 72 },
]

type Phase = 'ready' | 'playing' | 'dead' | 'won'

/** Le potager de Winnie : garder les quatre fleurs en vie pendant quinze secondes, pour une fois. */
export function GardenGame({ onWin }: { onWin: () => void }) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [levels, setLevels] = useState(() => FLOWERS.map((flower) => flower.start))
  const [left, setLeft] = useState(DURATION)
  const levelsRef = useRef(levels)
  const startRef = useRef(0)

  useEffect(() => {
    if (phase !== 'playing') return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      const next = levelsRef.current.map((level, index) => Math.max(0, level - FLOWERS[index].thirst * dt))
      levelsRef.current = next
      setLevels(next)
      const remaining = Math.max(0, DURATION - (now - startRef.current) / 1000)
      setLeft(remaining)
      if (next.some((level) => level <= 0)) {
        setPhase('dead')
        return
      }
      if (remaining <= 0) {
        setPhase('won')
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phase])

  useEffect(() => {
    if (phase !== 'won') return
    const timer = window.setTimeout(onWin, 900)
    return () => window.clearTimeout(timer)
  }, [phase, onWin])

  const start = () => {
    const fresh = FLOWERS.map((flower) => flower.start)
    levelsRef.current = fresh
    setLevels(fresh)
    setLeft(DURATION)
    startRef.current = performance.now()
    setPhase('playing')
  }

  const water = (index: number) => {
    if (phase !== 'playing') return
    const next = levelsRef.current.map((level, i) => (i === index ? Math.min(100, level + WATER) : level))
    levelsRef.current = next
    setLevels(next)
  }

  return (
    <div className="garden" data-phase={phase}>
      <div className="garden__bed">
        {FLOWERS.map((flower, index) => {
          const level = levels[index]
          const dead = level <= 0
          return (
            <button
              key={flower.emoji}
              type="button"
              className="garden__pot"
              data-thirsty={level < 30}
              aria-label={`Arroser ${flower.emoji}`}
              onClick={() => water(index)}
            >
              <span className="garden__flower" style={{ rotate: `${dead ? 80 : (1 - level / 100) * 35}deg` }}>
                {dead ? '🥀' : flower.emoji}
              </span>
              <span className="garden__gauge">
                <span className="garden__water" style={{ height: `${level}%` }} />
              </span>
            </button>
          )
        })}
      </div>
      {phase === 'playing' && <p className="garden__time">{Math.ceil(left)} s</p>}
      {phase === 'ready' && (
        <button type="button" className="button" onClick={start}>
          Prendre l’arrosoir
        </button>
      )}
      {phase === 'dead' && (
        <>
          <p className="garden__hint">Elle est morte. Tu avais raison.</p>
          <button type="button" className="button" onClick={start}>
            Replanter
          </button>
        </>
      )}
      {phase === 'won' && <p className="garden__hint">Elles sont toutes vivantes. Pour une fois.</p>}
      {phase === 'playing' && <p className="garden__hint">Touche une fleur pour l’arroser.</p>}
    </div>
  )
}
