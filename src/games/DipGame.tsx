import { useEffect, useRef, useState } from 'react'
import type { GameProps } from './types'

const TOTAL = 6
/** Temps qu'il faut pour plonger l'écorce jusqu'au fond de la casserole, en millisecondes. */
const FULL_DIP = 1900
/** En dessous de ce niveau (sur 100), il n'y a pas assez de chocolat : on recommence. */
const MIN_LEVEL = 40
/** Au-dessus, elle est très enrobée : ça compte, mais on la taquine. */
const GREEDY_LEVEL = 85
/** Profondeur maximale de la plongée, et espace entre le bas de l'écorce et le chocolat, en pixels. */
const DEPTH = 78
const GAP = 14

type Phase = 'idle' | 'dipping' | 'result'
type Outcome = 'little' | 'good' | 'greedy' | 'fell'

const CALLS: Record<Outcome, string> = {
  little: 'Pas assez de chocolat',
  good: 'Parfaite !',
  greedy: 'Gourmande !',
  fell: 'Plouf ! Elle est tombée dedans',
}

/** Hauteur de chocolat sur l'écorce, en pixels, pour un niveau de plongée donné. */
const coatOf = (level: number) => Math.max(0, (level / 100) * DEPTH - GAP)

/**
 * Tremper six écorces d'orange dans le chocolat : on maintient pour plonger,
 * on relâche quand l'écorce est bien enrobée. Trop tôt, il n'y a pas assez de chocolat ;
 * si on ne relâche jamais, elle tombe au fond.
 */
export function DipGame({ onWin }: GameProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  /** Niveau de plongée de l'écorce en cours, de 0 à 100. */
  const [level, setLevel] = useState(0)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  /** Les orangettes réussies : le niveau d'enrobage de chacune. */
  const [done, setDone] = useState<number[]>([])
  const levelRef = useRef(0)
  const startedAt = useRef(0)
  const frame = useRef(0)
  const timers = useRef<number[]>([])

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      timers.current.forEach((timer) => window.clearTimeout(timer))
    },
    [],
  )

  const later = (action: () => void, delay: number) => {
    timers.current.push(window.setTimeout(action, delay))
  }

  const reset = () => {
    levelRef.current = 0
    setLevel(0)
    setOutcome(null)
  }

  /** L'écorce ressort (ou pas) : on juge le résultat. */
  const settle = (reached: number) => {
    cancelAnimationFrame(frame.current)
    setPhase('result')
    const result: Outcome =
      reached >= 100 ? 'fell' : reached < MIN_LEVEL ? 'little' : reached >= GREEDY_LEVEL ? 'greedy' : 'good'
    setOutcome(result)

    if (result === 'fell' || result === 'little') {
      later(() => {
        reset()
        setPhase('idle')
      }, 1150)
      return
    }

    later(() => {
      setDone((list) => [...list, reached])
      reset()
      if (done.length + 1 >= TOTAL) later(onWin, 550)
      else setPhase('idle')
    }, 850)
  }

  const start = () => {
    if (phase !== 'idle') return
    setPhase('dipping')
    startedAt.current = performance.now()
    const tick = (now: number) => {
      const reached = Math.min(100, ((now - startedAt.current) / FULL_DIP) * 100)
      levelRef.current = reached
      setLevel(reached)
      if (reached >= 100) {
        settle(100)
        return
      }
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }

  const release = () => {
    if (phase === 'dipping') settle(levelRef.current)
  }

  // L'écorce descend pendant qu'on maintient ; elle reste au fond si elle est tombée, sinon elle remonte.
  const depth = phase === 'dipping' || outcome === 'fell' ? (level / 100) * DEPTH : 0

  return (
    <>
      <div
        className="dip"
        data-phase={phase}
        role="button"
        tabIndex={0}
        aria-label="Maintiens pour tremper l’écorce d’orange, relâche pour la sortir"
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          start()
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onKeyDown={(event) => {
          if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) {
            event.preventDefault()
            start()
          }
        }}
        onKeyUp={(event) => {
          if (event.key === ' ' || event.key === 'Enter') release()
        }}
        // Sur téléphone, un appui long ne doit pas ouvrir de menu.
        onContextMenu={(event) => event.preventDefault()}
      >
        {/* La jauge : crème = trop peu, vert = parfaite, jaune = gourmande. */}
        <div className="dip__gauge" aria-hidden="true">
          <span className="dip__marker" style={{ top: `${level}%` }} />
        </div>

        <div
          className="dip__stick"
          data-outcome={outcome ?? 'none'}
          style={{ transform: `translateY(${depth}px)` }}
          aria-hidden="true"
        >
          <span className="dip__coat" style={{ height: coatOf(level) }} />
        </div>

        <div className="dip__pot" aria-hidden="true">
          <span className="dip__chocolate" />
          <span className="dip__handle" />
        </div>

        {outcome && (
          <p className="dip__call" data-good={outcome === 'good' || outcome === 'greedy'} role="status">
            {CALLS[outcome]}
          </p>
        )}
        {phase === 'idle' && done.length === 0 && <p className="dip__hint">Maintiens appuyé, puis relâche</p>}
      </div>

      <div className="dip-tray">
        {Array.from({ length: TOTAL }, (_, index) => (
          <span key={index} className="dip-tray__slot" data-filled={index < done.length}>
            {index < done.length && (
              <span className="dip-tray__orangette">
                <span style={{ height: `${(coatOf(done[index]) / 96) * 100}%` }} />
              </span>
            )}
          </span>
        ))}
        <p className="game__count" aria-live="polite">
          {done.length} / {TOTAL}
        </p>
      </div>
    </>
  )
}
