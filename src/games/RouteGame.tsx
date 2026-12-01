import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Bear, Cat } from './Bibs'
import type { GameProps } from './types'

/* Le plan est dessiné dans un repère de 300 × 260 ; les positions des étapes sont dans ce repère. */
const WIDTH = 300
const HEIGHT = 260
/** Temps de marche entre deux étapes, en millisecondes. */
const WALK = 950

type Stop = {
  emoji: string
  title: string
  line: string
  /** Couleur du tour de la pastille une fois l'étape dévoilée. */
  tone: string
  x: number
  y: number
  /** Le chemin qui y mène depuis l'étape précédente. */
  path: string
}

const START = { x: 34, y: 222 }

/* ✏️ Les étapes de la journée, dans l'ordre. Pour changer un texte, modifie `title` ou `line`. */
const STOPS: Stop[] = [
  {
    emoji: '🌊',
    title: 'L’océan',
    line: 'À l’Atelier des Lumières, sans quitter Paris.',
    tone: '#2b6f8f',
    x: 112,
    y: 184,
    path: 'M34 222C60 186 84 212 112 184',
  },
  {
    emoji: '📸',
    title: 'Le photomaton',
    line: 'Grimaces autorisées.',
    tone: '#96303a',
    x: 238,
    y: 206,
    path: 'M112 184C150 146 200 236 238 206',
  },
  {
    emoji: '🎄',
    title: 'Le marché de Noël',
    line: 'Vin chaud obligatoire.',
    tone: '#1f5244',
    x: 252,
    y: 120,
    path: 'M238 206C280 176 228 152 252 120',
  },
  {
    emoji: '🎞️',
    title: 'Les photos',
    line: 'On fait développer toutes celles de la journée.',
    tone: '#c8922f',
    x: 140,
    y: 102,
    path: 'M252 120C270 86 180 120 140 102',
  },
  {
    emoji: '🥂',
    title: 'La soirée',
    line: 'On retrouve les copains.',
    tone: '#1a2256',
    x: 56,
    y: 56,
    path: 'M140 102C100 84 96 46 56 56',
  },
]

const place = (point: { x: number; y: number }): CSSProperties => ({
  left: `${(point.x / WIDTH) * 100}%`,
  top: `${(point.y / HEIGHT) * 100}%`,
})

/**
 * Le plan de la journée : un chemin et cinq étapes cachées. Elle touche l'étape qui clignote,
 * vous deux marchez jusqu'à elle et elle se dévoile. Rien à réussir : c'est une façon de découvrir
 * le programme pas à pas. En relecture (depuis le mot), tout est déjà dévoilé.
 */
export function RouteGame({ replay = false, onWin }: GameProps) {
  const legs = useRef<Array<SVGPathElement | null>>([])
  const bibs = useRef<HTMLSpanElement>(null)
  const frame = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  /** Nombre d'étapes déjà dévoilées. */
  const [reached, setReached] = useState(replay ? STOPS.length : 0)
  /** L'étape dont on lit le texte ; aucune au départ. */
  const [selected, setSelected] = useState<number | null>(null)
  const [walking, setWalking] = useState(false)
  /** Compte les touchers sur une étape encore lointaine, pour faire signe vers la bonne. */
  const [nudge, setNudge] = useState(0)

  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      window.clearTimeout(timer.current)
    },
    [],
  )

  const arrive = (index: number) => {
    setReached(index + 1)
    setSelected(index)
    setWalking(false)
    if (index + 1 >= STOPS.length) timer.current = window.setTimeout(onWin, 1100)
  }

  /** Vous deux marchez le long du chemin jusqu'à l'étape `index`. */
  const walkTo = (index: number) => {
    const leg = legs.current[index]
    const token = bibs.current
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!leg || !token || still) {
      arrive(index)
      return
    }
    setWalking(true)
    const length = leg.getTotalLength()
    const startedAt = performance.now()
    const step = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / WALK)
      // Départ et arrivée en douceur.
      const eased = progress * progress * (3 - 2 * progress)
      const point = leg.getPointAtLength(eased * length)
      token.style.left = `${(point.x / WIDTH) * 100}%`
      token.style.top = `${(point.y / HEIGHT) * 100}%`
      if (progress < 1) frame.current = requestAnimationFrame(step)
      else arrive(index)
    }
    frame.current = requestAnimationFrame(step)
  }

  const touch = (index: number) => {
    if (walking) return
    if (index < reached) setSelected(index)
    else if (index === reached) walkTo(index)
    else setNudge((count) => count + 1)
  }

  const stop = selected === null ? null : STOPS[selected]

  return (
    <>
      <div className="route">
        <svg className="route__map" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">
          {/* Un fond de plan : la Seine, deux parcs, quelques rues. */}
          <path d="M-10 168C50 132 110 186 176 150S270 62 312 84" fill="none" stroke="#cfe2ec" strokeWidth="24" />
          <ellipse cx="196" cy="54" rx="34" ry="20" fill="#dcead0" />
          <ellipse cx="42" cy="134" rx="26" ry="17" fill="#dcead0" />
          <g stroke="#ecdcc0" strokeWidth="3" strokeLinecap="round">
            <path d="M0 40L120 10M96 260L140 150M300 150L206 232M178 0L212 96M0 236L84 248" />
          </g>
          {STOPS.map((item, index) => (
            <path
              key={item.title}
              ref={(element) => {
                legs.current[index] = element
              }}
              className="route__leg"
              data-done={index < reached}
              d={item.path}
            />
          ))}
        </svg>

        <span className="route__home" style={place(START)} aria-hidden="true">
          🏠
        </span>

        {STOPS.map((item, index) => {
          const state = index < reached ? 'done' : index === reached ? 'next' : 'hidden'
          return (
            <button
              // Rejoué (key) à chaque toucher trop lointain, pour que l'étape à suivre fasse signe.
              key={state === 'next' ? `${index}-${nudge}` : index}
              type="button"
              className="route__stop"
              data-state={state}
              data-selected={selected === index}
              data-nudged={state === 'next' && nudge > 0}
              style={{ ...place(item), '--tone': item.tone } as CSSProperties}
              aria-label={state === 'done' ? `Étape ${index + 1} : ${item.title}` : `Étape ${index + 1}, encore cachée`}
              aria-disabled={state === 'hidden'}
              onClick={() => touch(index)}
            >
              {state === 'done' ? item.emoji : '?'}
            </button>
          )
        })}

        <span
          ref={bibs}
          className="route__bibs"
          data-walking={walking}
          style={place(reached === 0 ? START : STOPS[reached - 1])}
          aria-hidden="true"
        >
          <Cat />
          <Bear />
        </span>
      </div>

      <div className="route__caption" key={selected ?? 'depart'} aria-live="polite">
        {stop ? (
          <>
            <p className="route__title">
              <span className="route__num">
                {selected! + 1} / {STOPS.length}
              </span>{' '}
              {stop.title}
            </p>
            <p className="route__line">{stop.line}</p>
          </>
        ) : replay ? (
          <>
            <p className="route__title">Le programme</p>
            <p className="route__line">Touche une étape pour la relire.</p>
          </>
        ) : (
          <>
            <p className="route__title">Avant de partir</p>
            <p className="route__line">N’oublie pas l’appareil photo jetable. Puis touche l’étape qui clignote.</p>
          </>
        )}
      </div>
    </>
  )
}
