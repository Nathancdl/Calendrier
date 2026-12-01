import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import type { GameProps } from './types'

/** Les trois manches : de plus en plus d'échanges, de plus en plus vite (`speed` = durée d'un échange, en millisecondes). */
const ROUNDS = [
  { swaps: 3, speed: 560 },
  { swaps: 5, speed: 430 },
  { swaps: 7, speed: 330 },
]
/** Petite pause entre deux échanges, en millisecondes. */
const PAUSE = 70
/** Temps que met une boule à monter ou à redescendre (le même que dans la feuille de styles). */
const LIFT = 380

const PLACES = ['de gauche', 'du milieu', 'de droite']
const PAIRS: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [0, 2],
]

type Phase = 'ready' | 'shuffling' | 'pick' | 'found'
/** Une boule : sa place (0 à 2), et de quel côté elle passe pendant un échange (devant ou derrière). */
type Ball = { slot: number; arc: 'front' | 'back' | 'none'; turn: number }
type Call = { text: string; good: boolean; id: number }

/**
 * Tire les échanges d'une manche : jamais deux fois de suite la même paire (ça s'annulerait),
 * et la boule de Winnie bouge dès le premier échange.
 */
function planSwaps(count: number, bearSlot: number) {
  const plan: Array<[number, number]> = []
  let last = -1
  for (let index = 0; index < count; index++) {
    let choices = PAIRS.map((_, pair) => pair).filter((pair) => pair !== last)
    if (index === 0) choices = choices.filter((pair) => PAIRS[pair].includes(bearSlot))
    last = choices[Math.floor(Math.random() * choices.length)]
    plan.push(PAIRS[last])
  }
  return plan
}

/** Une boule de Noël rouge à ruban doré. Les trois sont identiques : c'est tout le jeu. */
function Bauble() {
  const id = `boule-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <svg viewBox="0 0 80 92" aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-rouge`} cx="0.36" cy="0.3" r="0.78">
          <stop offset="0" stopColor="#f0776a" />
          <stop offset="0.42" stopColor="#c23a40" />
          <stop offset="1" stopColor="#74182a" />
        </radialGradient>
        <linearGradient id={`${id}-or`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#c98f2e" />
          <stop offset="0.4" stopColor="#ffe3a1" />
          <stop offset="1" stopColor="#b97f22" />
        </linearGradient>
        <clipPath id={`${id}-rond`}>
          <circle cx="40" cy="52" r="38" />
        </clipPath>
      </defs>

      {/* l'anneau et le capuchon doré */}
      <circle cx="40" cy="5.5" r="3.6" fill="none" stroke="#e8b44f" strokeWidth="1.8" />
      <rect x="31.5" y="8" width="17" height="9" rx="2.2" fill={`url(#${id}-or)`} />

      <circle cx="40" cy="52" r="38" fill={`url(#${id}-rouge)`} />
      <g clipPath={`url(#${id}-rond)`}>
        {/* le ruban doré, bombé comme la boule, avec ses petits points */}
        <path d="M0 44Q40 58 80 44V55Q40 69 0 55Z" fill={`url(#${id}-or)`} />
        <path
          d="M0 49.5Q40 63.5 80 49.5"
          fill="none"
          stroke="#96303a"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeDasharray="0.1 6.4"
        />
        <path d="M0 39.5Q40 53.5 80 39.5" fill="none" stroke="#ffd98f" strokeWidth="1" opacity="0.55" />
        <path d="M0 59.5Q40 73.5 80 59.5" fill="none" stroke="#ffd98f" strokeWidth="1" opacity="0.55" />
      </g>
      {/* le reflet */}
      <ellipse cx="25" cy="33" rx="6.5" ry="12" fill="#fff" opacity="0.3" transform="rotate(32 25 33)" />
      <circle cx="40" cy="52" r="37.4" fill="none" stroke="#5b0f1f" strokeOpacity="0.35" strokeWidth="1.2" />
    </svg>
  )
}

/**
 * Le bonneteau de Noël : Winnie est accroché derrière une des trois boules, elles s'échangent,
 * et il faut retrouver la bonne. Trois manches, de plus en plus rapides.
 * Si elle se trompe, la boule remonte, vide, et elle retente : on ne peut pas perdre.
 */
export function ShellGame({ onWin }: GameProps) {
  /** La boule derrière laquelle Winnie est accroché : la même pendant toute la partie. */
  const [bear] = useState(() => Math.floor(Math.random() * 3))
  const [balls, setBalls] = useState<Ball[]>(() => [0, 1, 2].map((slot) => ({ slot, arc: 'none', turn: 0 })))
  /** Les boules remontées : au départ, celle de Winnie, pour montrer où il est. */
  const [up, setUp] = useState<ReadonlySet<number>>(() => new Set([bear]))
  const [phase, setPhase] = useState<Phase>('ready')
  /** Nombre de manches réussies. */
  const [found, setFound] = useState(0)
  const [speed, setSpeed] = useState(ROUNDS[0].speed)
  const [call, setCall] = useState<Call | null>(null)
  /** Les places à jour, lisibles depuis les minuteries sans attendre le prochain rendu. */
  const places = useRef(balls)
  const calls = useRef(0)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])

  const later = (action: () => void, delay: number) => {
    timers.current.push(window.setTimeout(action, delay))
  }

  const announce = (text: string, good: boolean) => {
    calls.current += 1
    setCall({ text, good, id: calls.current })
  }

  /** Les boules des places a et b s'échangent : l'une passe devant, l'autre derrière. */
  const swap = ([a, b]: [number, number], index: number) => {
    const next = places.current.map((ball): Ball => {
      if (ball.slot !== a && ball.slot !== b) return ball
      const front = (ball.slot === a) === (index % 2 === 0)
      return { slot: ball.slot === a ? b : a, arc: front ? 'front' : 'back', turn: ball.turn + 1 }
    })
    places.current = next
    setBalls(next)
  }

  const shuffle = (round: number) => {
    const { swaps, speed: pace } = ROUNDS[round]
    setPhase('shuffling')
    setSpeed(pace)
    setCall(null)
    planSwaps(swaps, places.current[bear].slot).forEach((pair, index) => {
      later(() => swap(pair, index), index * (pace + PAUSE))
    })
    later(() => setPhase('pick'), swaps * (pace + PAUSE))
  }

  /** Premier toucher : la boule redescend sur Winnie, puis ça mélange. */
  const start = () => {
    if (phase !== 'ready') return
    setPhase('shuffling')
    setUp(new Set())
    later(() => shuffle(0), LIFT + 200)
  }

  const pick = (id: number) => {
    if (phase !== 'pick' || up.has(id)) return
    setUp(new Set(up).add(id))
    if (id !== bear) {
      announce('Pas ici !', false)
      return
    }

    const total = found + 1
    setFound(total)
    setPhase('found')
    announce(up.size === 0 ? 'Trouvé !' : 'Le voilà !', true)
    if (total >= ROUNDS.length) {
      later(onWin, 750)
      return
    }
    later(() => {
      setUp(new Set())
      later(() => shuffle(total), LIFT + 250)
    }, 1150)
  }

  const hint =
    phase === 'ready'
      ? 'Repère Winnie, puis touche pour mélanger'
      : phase === 'shuffling'
        ? 'Ne quitte pas sa boule des yeux…'
        : phase === 'pick'
          ? 'Où est Winnie ? Touche une boule'
          : found >= ROUNDS.length
            ? 'Tu as l’œil !'
            : found === ROUNDS.length - 1
              ? 'Dernière manche, encore plus vite'
              : 'Bien vu ! On accélère'

  return (
    <>
      <div className="shell" data-phase={phase} style={{ '--speed': `${speed}ms` } as CSSProperties} onClick={start}>
        {balls.map((ball, id) => (
          <div key={id} className="shell__cup" data-arc={ball.arc} style={{ '--slot': ball.slot } as CSSProperties}>
            {/* Remonté à chaque échange (key) : c'est ce qui relance le passage devant ou derrière. */}
            <div key={ball.turn} className="shell__arc">
              {id === bear && (
                <span className="shell__bear" data-shown={up.has(id)} aria-hidden="true">
                  🧸
                </span>
              )}
              <button
                type="button"
                className="shell__ball"
                data-up={up.has(id)}
                aria-label={`Boule ${PLACES[ball.slot]}`}
                aria-disabled={phase === 'shuffling' || phase === 'found'}
                onClick={() => pick(id)}
              >
                <Bauble />
              </button>
            </div>
          </div>
        ))}

        {call && (
          <p key={call.id} className="shell__call" data-good={call.good} role="status">
            {call.text}
          </p>
        )}
      </div>

      <p className="shell__hint" aria-live="polite">
        {hint}
      </p>
      <p className="game__count">
        {found} / {ROUNDS.length}
      </p>
    </>
  )
}
