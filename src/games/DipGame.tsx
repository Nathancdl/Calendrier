import { useEffect, useId, useRef, useState } from 'react'
import type { GameProps } from './types'

/* Le contour d'une écorce d'orange confite : une lamelle un peu tordue, plus large au milieu. */
const PEEL =
  'M9 4C13 1 19 2 21 7C23 20 24 38 23 55C22 72 21 86 18 94C16 98 11 98 9 94C6 84 5 70 5 54C4 38 5 18 6 9C6 7 7 5 9 4Z'

/* Les petits pores du zeste. */
const PORES: Array<[number, number]> = [
  [13, 10], [18, 16], [10, 22], [16, 28], [20, 36], [12, 38], [17, 46], [9, 50],
  [14, 57], [20, 60], [11, 67], [17, 73], [13, 82], [18, 86], [10, 90],
]

/**
 * Une écorce d'orange confite, dessinée dans un repère de 28 × 100.
 * `coat` est la hauteur de chocolat depuis le bas, dans ce même repère.
 */
function Peel({ coat }: { coat: number }) {
  const id = `ecorce-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const top = 100 - coat
  return (
    <svg viewBox="0 0 28 100" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-zeste`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#ffc864" />
          <stop offset="0.45" stopColor="#f8951d" />
          <stop offset="1" stopColor="#d96506" />
        </linearGradient>
        <linearGradient id={`${id}-chocolat`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#7a4827" />
          <stop offset="0.5" stopColor="#4c2a14" />
          <stop offset="1" stopColor="#2b1507" />
        </linearGradient>
        <clipPath id={`${id}-forme`}>
          <path d={PEEL} />
        </clipPath>
      </defs>

      <path d={PEEL} fill={`url(#${id}-zeste)`} />
      <g clipPath={`url(#${id}-forme)`}>
        {/* le blanc de l'écorce, sur un bord */}
        <path d="M7 6C5 30 4 56 7 93" fill="none" stroke="#ffe7b8" strokeWidth="3.2" strokeLinecap="round" opacity="0.6" />
        {PORES.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="0.9" fill="#c25200" opacity="0.38" />
        ))}
        {/* le brillant du sucre */}
        <path d="M17 9C19 30 20 50 18 72" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" opacity="0.38" />

        {coat > 0 && (
          <>
            {/* le chocolat, avec sa petite vague en haut */}
            <path
              d={`M-1 ${top}q3.75 -3.2 7.5 0t7.5 0t7.5 0t7.5 0V101H-1Z`}
              fill={`url(#${id}-chocolat)`}
            />
            {coat > 14 && (
              <path
                d={`M9.5 ${top + 7}V93`}
                fill="none"
                stroke="#fff"
                strokeWidth="2"
                strokeLinecap="round"
                opacity="0.2"
              />
            )}
          </>
        )}
      </g>
      <path d={PEEL} fill="none" stroke="#a84800" strokeOpacity="0.35" strokeWidth="0.8" />
    </svg>
  )
}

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

        <svg className="dip__steam" viewBox="0 0 150 40" aria-hidden="true">
          <path d="M34 38c-6-8 6-12 0-20s6-12 0-18" />
          <path d="M116 38c-6-8 6-12 0-20s6-12 0-18" />
        </svg>

        {/* L'arrière de la casserole : le chocolat fondu, derrière l'écorce. */}
        <svg className="dip__pot dip__pot--back" viewBox="0 0 190 100" aria-hidden="true">
          <ellipse cx="75" cy="12" rx="70" ry="11" fill="#4a2812" />
          <ellipse cx="75" cy="12" rx="64" ry="8.5" fill="#6b3d20" />
          <path d="M30 10c14-5 34-6 52-4" fill="none" stroke="#9a6238" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        </svg>

        <div
          className="dip__stick"
          data-outcome={outcome ?? 'none'}
          style={{ transform: `translateY(${depth}px)` }}
          aria-hidden="true"
        >
          <Peel coat={coatOf(level)} />
        </div>

        {/* L'avant de la casserole, devant l'écorce : ce qui plonge disparaît dans le chocolat. */}
        <svg className="dip__pot dip__pot--front" viewBox="0 0 190 100" aria-hidden="true">
          <defs>
            <linearGradient id="dip-cuivre" x1="0" x2="1" y1="0" y2="0">
              <stop offset="0" stopColor="#c9703f" />
              <stop offset="0.28" stopColor="#e9a06a" />
              <stop offset="0.6" stopColor="#b9602f" />
              <stop offset="1" stopColor="#8a3f1c" />
            </linearGradient>
          </defs>
          <ellipse cx="78" cy="92" rx="66" ry="6" fill="#2b1a22" opacity="0.14" />
          <rect x="143" y="24" width="45" height="9" rx="4.5" fill="#3b2010" />
          <circle cx="182" cy="28.5" r="2" fill="#7a4827" />
          {/* la moitié avant du chocolat, puis le corps en cuivre */}
          <path d="M11 12A64 8.5 0 0 0 139 12Z" fill="#5a3219" />
          <path d="M5 12A70 11 0 0 0 145 12V58Q145 86 117 86H33Q5 86 5 58Z" fill="url(#dip-cuivre)" />
          <path d="M5 12A70 11 0 0 0 145 12" fill="none" stroke="#f3c090" strokeWidth="2" />
          <path d="M22 30V62Q22 74 34 76" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.28" />
          <ellipse className="dip__ripple" cx="75" cy="13.5" rx="15" ry="3.2" fill="none" stroke="#a9744a" strokeWidth="1.5" />
        </svg>

        {(outcome === 'good' || outcome === 'greedy') && <span className="dip__drip" aria-hidden="true" />}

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
                <Peel coat={coatOf(done[index])} />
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
