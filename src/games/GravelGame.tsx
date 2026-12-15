import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Bear, Cat } from './Bibs'
import type { GameProps } from './types'

/*
 * Les angles sont en degrés, les longueurs en centièmes de la largeur de la scène
 * (l'unité `cqw` de la feuille de styles).
 */

/** ✏️ Durée de la traversée quand elle ne tombe pas, en secondes. */
const DURATION = 18
/** ✏️ Force avec laquelle elle bascule une fois penchée : douce à l'entrée, plus forte près de la tribune. */
const TIP = [1.8, 4.5]
/** Le frein : sans lui, elle se balancerait sans fin. */
const DAMPING = 2.1
/** Une touche sur une flèche : un élan de ce côté, et un petit coup tout de suite pour que ça réponde. */
const PUSH = 17
const NUDGE = 1.2
/** ✏️ Le coup que donne un gros gravier : à l'entrée, puis près de la tribune. */
const KICK = [23, 42]
/** Au-delà de cet angle, elle tombe. */
const FALL = 34
/** À partir de cet angle, la flèche qui la redresse s'allume ; elle s'éteint un peu en dessous. */
const GLOW = 7
const CALM = 5
/** Où sont les gros graviers, en part du chemin (0 : l'entrée, 1 : la tribune). */
const STONES = [0.08, 0.17, 0.26, 0.35, 0.44, 0.52, 0.6, 0.68, 0.75, 0.82, 0.89]
/** Longueur du chemin qui défile, et place du chat dans la scène (son milieu). */
const SCROLL = 200
const CAT = 50
/** Couchée par terre, elle est presque à plat. */
const FLAT = 86

/** Durées des petites scènes, en millisecondes (les mêmes que dans la feuille de styles). */
const DOWN = 1700
const RISE = 380
/** Une fois relevée, elle ne bascule pas tout de suite : le temps de reprendre ses appuis. */
const GRACE = 700
const ARRIVE = 700

/**
 * ✏️ Ce qui s'affiche quand elle tombe, dans l'ordre, puis ça recommence.
 * Ce sont vos mots du 15 décembre, à peine arrangés : les tiens (« la terre des légendes de Bauer »,
 * « l'amour que tu éprouves pour ce club ») et les siens (« savourer la chute »).
 */
const LINES = [
  'Tu t’imprègnes de la terre des légendes de Bauer.',
  'Tu savoures la chute.',
  'C’est beau, l’amour que tu éprouves pour ce club.',
]

type Phase = 'walking' | 'down' | 'rising' | 'arrived'
/** Un côté : -1 pour la gauche, 1 pour la droite. */
type Side = -1 | 1

const cqw = (value: number) => `${value.toFixed(2)}cqw`

/**
 * Les graviers de Bauer : elle traverse le stade jusqu'à la tribune, où Winnie l'attend. Les gros graviers
 * la font pencher ; la flèche qui la redresse s'allume, elle la touche. Si elle penche trop, elle mange les
 * graviers, une de vos phrases s'affiche, et elle se relève là où elle est tombée. On ne peut pas perdre.
 */
export function GravelGame({ onWin }: GameProps) {
  const [phase, setPhase] = useState<Phase>('walking')
  const [falls, setFalls] = useState(0)
  /** Le côté de la dernière chute, pour la poussière. */
  const [side, setSide] = useState<Side>(1)
  /** La flèche à toucher pour se redresser, ou 0 quand elle tient debout. */
  const [urge, setUrge] = useState<Side | 0>(0)
  /** Nombre de gros graviers déjà passés : ceux-là ont volé. */
  const [passed, setPassed] = useState(0)
  /** Vrai sur les derniers mètres, pour le mot d'encouragement. */
  const [close, setClose] = useState(false)

  const scene = useRef<HTMLDivElement>(null)
  /** L'état du jeu d'une image à l'autre : il change trop vite pour passer par React. */
  const sim = useRef({ lean: 0, speed: 0, progress: 0, next: 0, grace: 1000, urge: 0 as Side | 0, falls: 0 })
  const timers = useRef<number[]>([])
  const win = useRef(onWin)

  useEffect(() => {
    win.current = onWin
  })

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])

  // Tant qu'elle marche : elle avance, les graviers la bousculent, et elle bascule du côté où elle penche.
  useEffect(() => {
    if (phase !== 'walking') return
    const state = sim.current
    const later = (action: () => void, delay: number) => {
      timers.current.push(window.setTimeout(action, delay))
    }
    /** Reporte l'état sur la scène : la feuille de styles fait le reste. */
    const paint = (sway = 0) => {
      const style = scene.current?.style
      if (!style) return
      style.setProperty('--lean', (state.lean + sway).toFixed(2))
      style.setProperty('--scroll', (state.progress * SCROLL).toFixed(2))
      style.setProperty('--progress', state.progress.toFixed(4))
    }
    const calm = () => {
      state.urge = 0
      setUrge(0)
    }

    let last = performance.now()
    let frame = 0
    const tick = (now: number) => {
      // Un onglet resté en arrière-plan ne doit pas la faire tomber d'un coup au retour.
      const dt = Math.min(0.032, Math.max(0, now - last) / 1000)
      last = now

      const tip = TIP[0] + (TIP[1] - TIP[0]) * state.progress
      if (state.grace > 0) state.grace -= dt * 1000
      else state.speed += tip * state.lean * dt
      state.speed -= state.speed * DAMPING * dt
      state.lean += state.speed * dt
      state.progress = Math.min(1, state.progress + dt / DURATION)

      // Un gros gravier sous le pied : le premier la pousse toujours à droite, les autres au hasard.
      if (state.next < STONES.length && state.progress >= STONES[state.next]) {
        const toward = state.next === 0 || Math.random() < 0.5 ? 1 : -1
        state.speed += toward * (KICK[0] + (KICK[1] - KICK[0]) * state.progress)
        state.next += 1
        setPassed(state.next)
      }
      if (state.progress > 0.72) setClose(true)

      if (Math.abs(state.lean) >= FALL) {
        // Elle mange les graviers, puis se relève là où elle est tombée.
        const toward: Side = state.lean > 0 ? 1 : -1
        state.lean = toward * FLAT
        state.speed = 0
        state.falls += 1
        paint()
        calm()
        setSide(toward)
        setFalls(state.falls)
        setPhase('down')
        later(() => {
          state.lean = 0
          paint()
          setPhase('rising')
        }, DOWN)
        later(() => {
          state.grace = GRACE
          setPhase('walking')
        }, DOWN + RISE)
        return
      }

      if (state.progress >= 1) {
        state.lean = 0
        state.speed = 0
        paint()
        calm()
        setPhase('arrived')
        later(() => win.current(), ARRIVE)
        return
      }

      // Un léger dandinement, pour qu'elle ait l'air de marcher.
      paint(Math.sin(now / 110) * 1.1)
      const want: Side | 0 = state.lean > GLOW ? -1 : state.lean < -GLOW ? 1 : Math.abs(state.lean) < CALM ? 0 : state.urge
      if (want !== state.urge) {
        state.urge = want
        setUrge(want)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phase])

  /** Une touche sur une flèche : elle repart de ce côté. */
  const push = (toward: Side) => {
    if (phase !== 'walking') return
    sim.current.speed += toward * PUSH
    sim.current.lean += toward * NUDGE
  }

  const walking = phase === 'walking'
  const arrived = phase === 'arrived'
  const hint = arrived
    ? falls === 0
      ? 'Pas un gravier. Tu avais déjà donné, le jour du match.'
      : 'N’est pas experte en foot qui n’a pas mangé les graviers de Bauer.'
    : !walking
      ? 'On se relève…'
      : close
        ? 'La tribune est juste là, ça secoue.'
        : 'Touche la flèche qui s’allume pour te redresser.'

  return (
    <>
      <div
        ref={scene}
        className="gravel"
        data-phase={phase}
        data-falls={falls}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
          event.preventDefault()
          if (!event.repeat) push(event.key === 'ArrowLeft' ? -1 : 1)
        }}
      >
        {/* Au fond, la tribune d'en face. Devant, tout ce qui défile avec le chemin. */}
        <div className="gravel__back" />
        <div className="gravel__world">
          <div className="gravel__pitch" />
          <div className="gravel__rail" />
          <div className="gravel__ground" />
          <div className="gravel__gate">
            <span>Bauer</span>
          </div>
          {/* La tribune d'arrivée : Winnie y garde sa place. */}
          <div className="gravel__stand">
            <div className="gravel__roof" />
            <div className="gravel__seats" />
            <div className="gravel__bear" data-cheer={arrived}>
              <Bear blink={phase === 'down'} />
            </div>
            <div className="gravel__wall">★</div>
          </div>
          {STONES.map((at, index) => (
            <span
              key={at}
              className="gravel__stone"
              data-kicked={index < passed}
              style={{ left: cqw(CAT + at * SCROLL) }}
            />
          ))}
        </div>

        {/* Elle : la tête du chat, une écharpe de supportrice, un manteau et deux pieds. */}
        <div className="gravel__cat" data-walking={walking} data-cheer={arrived}>
          <div className="gravel__tilt">
            <span className="gravel__coat" />
            <span className="gravel__scarf" />
            <span className="gravel__foot" data-foot="a" />
            <span className="gravel__foot" data-foot="b" />
            <div className="gravel__head">
              <Cat blink={phase === 'down'} />
            </div>
          </div>
        </div>

        {phase === 'down' && (
          <>
            <span key={`dust-${falls}`} className="gravel__dust" style={{ '--side': side } as CSSProperties} />
            <p key={`say-${falls}`} className="gravel__say" role="status">
              {LINES[(falls - 1) % LINES.length]}
            </p>
          </>
        )}

        {/* Le chemin parcouru : de l'entrée à l'étoile. */}
        <div className="gravel__track">
          <span className="gravel__dot" />
        </div>

        {arrived && <p className="gravel__stamp">Experte en foot</p>}

        {/* Les deux moitiés de la scène : toucher à gauche la redresse vers la gauche, et pareil à droite. */}
        {([-1, 1] as const).map((toward) => (
          <button
            key={toward}
            type="button"
            className="gravel__side"
            data-side={toward < 0 ? 'left' : 'right'}
            data-urge={urge === toward}
            aria-label={toward < 0 ? 'Redresser vers la gauche' : 'Redresser vers la droite'}
            aria-disabled={!walking}
            onPointerDown={(event) => {
              if (event.pointerType === 'mouse' && event.button !== 0) return
              push(toward)
            }}
            onKeyDown={(event) => {
              if (event.key !== ' ' && event.key !== 'Enter') return
              event.preventDefault()
              if (!event.repeat) push(toward)
            }}
          >
            <span className="gravel__arrow">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={toward < 0 ? 'M15 5l-7 7l7 7' : 'M9 5l7 7l-7 7'} />
              </svg>
            </span>
          </button>
        ))}
      </div>

      <p className="gravel__hint" aria-live="polite">
        {hint}
      </p>
      <p className="game__count">Graviers mangés : {falls}</p>
    </>
  )
}
