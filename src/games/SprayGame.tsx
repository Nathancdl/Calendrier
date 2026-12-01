import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import type { GameProps } from './types'

/* Le panier est découpé en petites cases : chacune retient à quel point elle est parfumée, de 0 à 1. */
const COLS = 6
const ROWS = 5
const CELLS = COLS * ROWS
/** Un pschitt, en cases : plein effet jusqu'à CORE du point touché, puis de moins en moins, plus rien au-delà de RADIUS. */
const CORE = 0.6
const RADIUS = 1.55
/** Niveau moyen à atteindre sur tout le panier pour afficher 100 %. */
const TARGET = 0.78
/** Le parfum s'évapore : toutes les TICK millisecondes, chaque case garde DECAY de son niveau (environ -3 % par seconde). */
const TICK = 200
const DECAY = 0.994
/** En dessous de ce gain, le pschitt est tombé sur un endroit déjà parfumé : on l'envoie voir ailleurs. */
const WEAK_GAIN = 0.8

type Puff = { id: number; x: number; y: number }

const mean = (levels: number[]) => levels.reduce((sum, level) => sum + level, 0) / levels.length
const emptyBed = () => Array.from({ length: CELLS }, () => 0)

/** Le petit flacon, gicleur à gauche, qui apparaît là où elle vaporise. */
function Bottle() {
  return (
    <svg className="spray__bottle" viewBox="0 0 40 48" aria-hidden="true">
      <rect x="3" y="5.2" width="12" height="4" rx="1.2" fill="#2b1a22" />
      <rect x="12" y="2" width="14" height="11" rx="2.6" fill="#3a2630" />
      <rect x="15" y="12" width="8" height="6" fill="#d8b46c" />
      <rect x="6" y="17" width="28" height="29" rx="6" fill="#fff8ec" stroke="#c9973f" strokeWidth="1.4" />
      <rect x="9" y="24" width="22" height="19" rx="3.5" fill="#f2b65a" />
      <path d="M10.6 21v21" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.6" strokeLinecap="round" />
      <text x="20.5" y="37.5" textAnchor="middle" fontSize="10" fontWeight="800" fill="#96303a">
        W
      </text>
    </svg>
  )
}

/**
 * Parfumer le panier : chaque toucher fait un pschitt là où elle touche. Il faut en mettre partout
 * (repasser au même endroit ne rapporte presque rien) pendant que le parfum s'évapore doucement.
 * On ne peut pas perdre : la jauge redescend juste un peu si elle traîne.
 */
export function SprayGame({ onWin }: GameProps) {
  /** Les niveaux à jour, lisibles tout de suite ; `view` en est la copie affichée. */
  const levels = useRef<number[]>(emptyBed())
  const [view, setView] = useState<number[]>(emptyBed)
  const [puffs, setPuffs] = useState<Puff[]>([])
  const [sprays, setSprays] = useState(0)
  /** Vrai quand le dernier pschitt est tombé sur un endroit déjà parfumé. */
  const [weak, setWeak] = useState(false)
  const [done, setDone] = useState(false)
  const ids = useRef(0)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])

  // L'évaporation, tant que la partie n'est pas finie.
  useEffect(() => {
    if (done) return
    const timer = window.setInterval(() => {
      levels.current = levels.current.map((level) => level * DECAY)
      setView(levels.current)
    }, TICK)
    return () => window.clearInterval(timer)
  }, [done])

  const later = (action: () => void, delay: number) => {
    timers.current.push(window.setTimeout(action, delay))
  }

  /** Un pschitt à l'endroit (x, y), en fractions de la largeur et de la hauteur du panier. */
  const spray = (x: number, y: number) => {
    if (done) return
    const column = x * COLS - 0.5
    const row = y * ROWS - 0.5
    let gain = 0
    const next = levels.current.map((level, index) => {
      const distance = Math.hypot((index % COLS) - column, Math.floor(index / COLS) - row)
      // Un pschitt ne s'ajoute pas au précédent : il remet la case au niveau qu'il dépose, si c'est plus.
      // Repasser au même endroit ne fait donc que compenser l'évaporation.
      const reach = Math.min(1, Math.max(0, (RADIUS - distance) / (RADIUS - CORE)))
      const value = Math.max(level, reach)
      gain += value - level
      return value
    })
    levels.current = next
    setView(next)
    setSprays((count) => count + 1)
    setWeak(gain < WEAK_GAIN)

    ids.current += 1
    const id = ids.current
    setPuffs((list) => [...list, { id, x, y }])
    later(() => setPuffs((list) => list.filter((puff) => puff.id !== id)), 650)

    if (mean(next) >= TARGET) {
      setDone(true)
      later(onWin, 800)
    }
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    spray((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height)
  }

  // Au clavier : chaque appui vaporise l'endroit le moins parfumé.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== ' ' && event.key !== 'Enter') return
    event.preventDefault()
    const driest = levels.current.indexOf(Math.min(...levels.current))
    spray(((driest % COLS) + 0.5) / COLS, (Math.floor(driest / COLS) + 0.5) / ROWS)
  }

  // 100 % n'est affiché qu'une fois gagné : avec l'évaporation, 99 % peut encore redescendre.
  const percent = done ? 100 : Math.min(99, Math.floor((mean(view) / TARGET) * 100))
  const hint = done
    ? 'Parfait, il y en a partout.'
    : sprays === 0
      ? 'Touche le panier pour vaporiser'
      : weak
        ? 'Déjà bien parfumé ici, va voir ailleurs'
        : percent >= 70
          ? 'Presque… encore quelques pschitts'
          : 'Encore, partout : les oreillers, la couette, Winnie'

  return (
    <>
      <div
        className="spray"
        data-done={done}
        role="button"
        tabIndex={0}
        aria-label="Vaporise le parfum partout sur le panier"
        onPointerDown={onPointerDown}
        onKeyDown={onKeyDown}
        onContextMenu={(event) => event.preventDefault()}
      >
        {/* Le panier vu de dessus : deux oreillers, la couette, et le petit Winnie qui le garde. */}
        <span className="spray__pillow spray__pillow--left" aria-hidden="true" />
        <span className="spray__pillow spray__pillow--right" aria-hidden="true" />
        <span className="spray__duvet" aria-hidden="true" />
        <span className="spray__plush" aria-hidden="true">
          🧸
        </span>

        {/* Le parfum déposé : un halo par case, plus ou moins visible selon son niveau. */}
        <div className="spray__scent" aria-hidden="true">
          {view.map((level, index) => (
            <span
              key={index}
              style={{
                left: `${(((index % COLS) + 0.5) / COLS) * 100}%`,
                top: `${((Math.floor(index / COLS) + 0.5) / ROWS) * 100}%`,
                opacity: level,
              }}
            />
          ))}
        </div>

        {puffs.map((puff) => (
          <span
            key={puff.id}
            className="spray__puff"
            style={{ left: `${puff.x * 100}%`, top: `${puff.y * 100}%` }}
            aria-hidden="true"
          >
            {Array.from({ length: 8 }, (_, index) => (
              <i key={index} style={{ '--a': `${index * 45 + (puff.id % 3) * 12}deg` } as CSSProperties} />
            ))}
            <Bottle />
          </span>
        ))}
      </div>

      <div
        className="spray__gauge"
        role="progressbar"
        aria-label="Ça sent Winnie"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
      <p className="spray__hint" aria-live="polite">
        {hint}
      </p>
      <p className="game__count">Ça sent Winnie&nbsp;: {percent}&nbsp;%</p>
    </>
  )
}
