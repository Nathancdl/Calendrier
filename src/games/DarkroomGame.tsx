import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react'
import { Bear, Cat } from './Bibs'
import type { GameProps } from './types'

type Photo = {
  /** Écrit à la main sous la photo. */
  caption: string
  emoji: string
  /** Couleur du fond de la photo. */
  tone: string
  /** Le raté de la photo : il cligne des yeux, ou elle tire la langue. */
  pose?: 'blink' | 'tongue'
}

/* ✏️ Les trois photos à révéler : la journée des bibs du samedi 12, dans l'ordre. */
const PHOTOS: Photo[] = [
  { caption: 'Bauer', emoji: '⚽', tone: '#2f8a52' },
  { caption: 'Le marché de Noël', emoji: '🎄', tone: '#96303a', pose: 'blink' },
  { caption: 'La soirée', emoji: '🥂', tone: '#1a2256', pose: 'tongue' },
]

/** ✏️ Chemin à parcourir avec le doigt pour révéler une photo, en largeurs de bac : plus c'est grand, plus c'est long. */
const EFFORT = 5
/** Ce qu'ajoute un appui au clavier (dix appuis révèlent une photo). */
const KEY_STEP = 0.1
/** Durées, en millisecondes : la photo qui sort du bain, puis la lumière qui se rallume avant la victoire. */
const LIFT = 750
const REVEAL = 1100
/** De combien la photo suit le doigt dans le bain, au plus (en centièmes de la largeur de la scène). */
const SWAY = 7

type Phase = 'bath' | 'lifting' | 'lit'

/** Un tirage : le papier blanc, l'image qui monte avec `developed` (de 0 à 1), et sa légende. */
function Print({ photo, developed = 1 }: { photo: Photo; developed?: number }) {
  return (
    <div className="darkroom__print" style={{ '--dev': developed, '--tone': photo.tone } as CSSProperties}>
      <div className="darkroom__image">
        <span className="darkroom__prop" aria-hidden="true">
          {photo.emoji}
        </span>
        <Cat tongue={photo.pose === 'tongue'} />
        <Bear blink={photo.pose === 'blink'} />
      </div>
      <span className="darkroom__caption">{photo.caption}</span>
    </div>
  )
}

/**
 * La chambre noire : sous la lampe rouge, une photo blanche trempe dans le bain. Elle pose le doigt et
 * l'agite ; l'image monte peu à peu. Révélée, la photo rejoint le fil et la suivante arrive. À la troisième,
 * la lumière se rallume. Rien à rater : il suffit d'agiter.
 */
export function DarkroomGame({ onWin }: GameProps) {
  /** Nombre de photos révélées et suspendues au fil. */
  const [done, setDone] = useState(0)
  /** Où en est la photo dans le bain, de 0 (blanche) à 1 (révélée). */
  const [progress, setProgress] = useState(0)
  const [phase, setPhase] = useState<Phase>('bath')
  /** Le doigt est posé dans le bain. */
  const [moving, setMoving] = useState(false)
  const paper = useRef<HTMLDivElement>(null)
  /** Le doigt en cours : son dernier point, et là où il s'est posé. */
  const drag = useRef<{ id: number; x: number; y: number; origin: number } | null>(null)
  /** Le même avancement que `progress`, lisible tout de suite entre deux mouvements du doigt. */
  const level = useRef(0)
  /** Au clavier, la photo va d'un côté puis de l'autre. */
  const side = useRef(1)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])

  const later = (action: () => void, delay: number) => {
    timers.current.push(window.setTimeout(action, delay))
  }

  /** La photo suit le doigt dans le bain. */
  const sway = (offset: number) => {
    if (paper.current) paper.current.style.transform = `translateX(${offset.toFixed(2)}cqw)`
  }

  const release = () => {
    drag.current = null
    setMoving(false)
    sway(0)
  }

  const develop = (amount: number) => {
    if (phase !== 'bath') return
    // Dix dixièmes n'arrivent pas tout à fait à 1 en additionnant : on arrondit la fin de course.
    const next = level.current + amount
    level.current = next > 0.999 ? 1 : next
    setProgress(level.current)
    if (level.current < 1) return

    // Révélée : elle sort du bain et rejoint le fil, puis la suivante arrive.
    release()
    setPhase('lifting')
    later(() => {
      const count = done + 1
      setDone(count)
      level.current = 0
      setProgress(0)
      if (count < PHOTOS.length) {
        setPhase('bath')
        return
      }
      setPhase('lit')
      later(onWin, REVEAL)
    }, LIFT)
  }

  const press = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (phase !== 'bath' || (event.pointerType === 'mouse' && event.button !== 0)) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: event.clientX }
    setMoving(true)
  }

  const move = (event: ReactPointerEvent<HTMLDivElement>) => {
    const finger = drag.current
    if (!finger || finger.id !== event.pointerId) return
    const width = event.currentTarget.clientWidth
    const distance = Math.hypot(event.clientX - finger.x, event.clientY - finger.y)
    finger.x = event.clientX
    finger.y = event.clientY
    sway(Math.max(-SWAY, Math.min(SWAY, ((event.clientX - finger.origin) / width) * 30)))
    develop(distance / (width * EFFORT))
  }

  const left = PHOTOS.length - done
  const hint =
    phase === 'lit'
      ? 'Lumière !'
      : phase === 'lifting'
        ? 'Révélée ! Au fil, pour sécher.'
        : progress >= 0.6
          ? 'Presque…'
          : progress > 0
            ? 'Encore, elle apparaît…'
            : done === 0
              ? 'Pose ton doigt dans le bain et agite la photo.'
              : left === 1
                ? 'La dernière.'
                : 'La suivante. Encore deux.'

  return (
    <>
      <div className="darkroom" data-phase={phase} data-lit={phase === 'lit'}>
        {/* Le fil où sèchent les photos révélées. */}
        <div className="darkroom__line" />
        {PHOTOS.slice(0, done).map((photo, index) => (
          <div key={photo.caption} className="darkroom__hung" style={{ '--slot': index } as CSSProperties}>
            <Print photo={photo} />
          </div>
        ))}

        {/* Le bac : c'est lui qu'elle agite, au doigt ou au clavier. */}
        <div
          className="darkroom__tray"
          role="button"
          tabIndex={0}
          aria-label="Agiter la photo dans le bain"
          aria-disabled={phase !== 'bath'}
          data-moving={moving}
          onPointerDown={press}
          onPointerMove={move}
          onPointerUp={release}
          onPointerCancel={release}
          onLostPointerCapture={release}
          onKeyDown={(event) => {
            if (!['ArrowLeft', 'ArrowRight', ' ', 'Enter'].includes(event.key)) return
            event.preventDefault()
            if (phase !== 'bath') return
            side.current = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : -side.current
            sway(side.current * SWAY)
            develop(KEY_STEP)
          }}
        >
          {phase !== 'lit' && (
            <div
              key={done}
              ref={paper}
              className="darkroom__paper"
              data-leaving={phase === 'lifting'}
              data-developed={Math.round(progress * 100)}
            >
              <Print photo={PHOTOS[Math.min(done, PHOTOS.length - 1)]} developed={phase === 'lifting' ? 1 : progress} />
            </div>
          )}
        </div>

        {/* La lampe rouge : elle teinte toute la pièce, et s'éteint quand tout est révélé. */}
        <div className="darkroom__safelight" />
      </div>

      <p className="darkroom__hint" aria-live="polite">
        {hint}
      </p>
      <p className="game__count">
        {done} / {PHOTOS.length}
      </p>
    </>
  )
}
