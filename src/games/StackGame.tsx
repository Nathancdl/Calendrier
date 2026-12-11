import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Bear } from './Bibs'
import type { GameProps } from './types'

/*
 * Toutes les mesures sont en centièmes de la largeur de la scène (l'unité `cqw` de la feuille de styles) :
 * la scène fait 100 de large, et tout suit quand l'écran change de taille.
 */

/** Nombre de caisses à empiler pour atteindre l'étagère. */
const CRATES = 5
/** Largeur et hauteur d'une caisse. */
const WIDTH = 24
const HEIGHT = 10
/** Hauteur du sol : la première caisse se pose dessus, sur la palette. */
const FLOOR = 7
/** La caisse glisse à cette hauteur au-dessus de la pile avant d'être lâchée. */
const HOVER = 7
/** Course de la caisse qui glisse (position de son bord gauche) : elle ne passe pas au-dessus de Winnie, à gauche. */
const MIN = 20
const MAX = 100 - WIDTH - 3
/** Centre de la palette : c'est là que commence la pile, au milieu de la course. */
const BASE = (MIN + MAX + WIDTH) / 2
/** Écart maximal, de centre à centre, pour que la caisse tienne sur celle du dessous. */
const TOLERANCE = 9
/** En dessous de cet écart, c'est posé pile dessus. */
const PERFECT = 2.2
/** Une caisse posée de travers se recale un peu : la pile penche, sans sortir de la scène. */
const SETTLE = 0.6
/** ✏️ Durée d'une traversée de la scène pour chaque caisse, en millisecondes : de plus en plus vite. */
const PACE = [1150, 1000, 880, 760, 660]

/** Durées des petites scènes, en millisecondes (les mêmes que dans la feuille de styles). */
const LAND = 260
const MISS = 650
const CLIMB = 800
const GRAB = 650

type Phase = 'sliding' | 'landing' | 'missed' | 'climbing' | 'done'
/** Une caisse posée : son bord gauche, et d'où elle est partie (pour la faire tomber depuis là). */
type Crate = { x: number; from: number; perfect: boolean }
type Call = { text: string; good: boolean; id: number }

/** Où en est la caisse qui glisse : un aller-retour régulier d'un bord à l'autre. */
function slideAt(elapsed: number, pace: number, fromLeft: boolean) {
  const cycle = (elapsed / pace) % 2
  const progress = cycle <= 1 ? cycle : 2 - cycle
  return fromLeft ? MIN + (MAX - MIN) * progress : MAX - (MAX - MIN) * progress
}

const cqw = (value: number) => `${value.toFixed(2)}cqw`

/**
 * Le pot tout là-haut : le pot de miel est sur l'étagère, Winnie attend en bas. Une caisse glisse au-dessus
 * de la pile ; elle touche pour la lâcher. Bien posée, la pile monte ; à côté, la caisse tombe et elle
 * recommence la même. À la cinquième, Winnie grimpe et attrape le pot. On ne peut pas perdre.
 */
export function StackGame({ onWin }: GameProps) {
  const [pile, setPile] = useState<Crate[]>([])
  const [phase, setPhase] = useState<Phase>('sliding')
  /** La caisse lâchée à côté, le temps qu'elle tombe. */
  const [lost, setLost] = useState<{ id: number; x: number; side: -1 | 1 } | null>(null)
  const [call, setCall] = useState<Call | null>(null)
  /** Winnie a le pot dans les pattes. */
  const [grabbed, setGrabbed] = useState(false)
  const slider = useRef<HTMLDivElement>(null)
  /** Bord gauche de la caisse qui glisse, à l'instant. */
  const position = useRef(MIN)
  /** Nombre de caisses lancées : chacune part du côté opposé à la précédente. */
  const launches = useRef(0)
  const calls = useRef(0)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])

  const level = pile.length
  /** Le centre à viser : la caisse du dessus, ou la palette pour la première. */
  const target = level > 0 ? pile[level - 1].x + WIDTH / 2 : BASE

  // La caisse glisse tant qu'elle n'est pas lâchée. Elle est placée avant le premier affichage, pour ne pas sauter.
  useLayoutEffect(() => {
    if (phase !== 'sliding') return
    const pace = PACE[Math.min(level, PACE.length - 1)]
    const fromLeft = launches.current % 2 === 0
    launches.current += 1
    const start = performance.now()
    let frame = 0
    const place = (now: number) => {
      position.current = slideAt(Math.max(0, now - start), pace, fromLeft)
      if (slider.current) slider.current.style.transform = `translateX(${cqw(position.current)})`
    }
    const tick = (now: number) => {
      place(now)
      frame = requestAnimationFrame(tick)
    }
    place(start)
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phase, level])

  const later = (action: () => void, delay: number) => {
    timers.current.push(window.setTimeout(action, delay))
  }

  const announce = (text: string, good: boolean) => {
    calls.current += 1
    setCall({ text, good, id: calls.current })
  }

  const drop = () => {
    if (phase !== 'sliding') return
    const x = position.current
    const offset = x + WIDTH / 2 - target

    if (Math.abs(offset) > TOLERANCE) {
      setLost({ id: calls.current, x, side: offset < 0 ? -1 : 1 })
      announce('À côté !', false)
      setPhase('missed')
      later(() => {
        setLost(null)
        setPhase('sliding')
      }, MISS)
      return
    }

    const perfect = Math.abs(offset) <= PERFECT
    const next = [...pile, { x: target + offset * SETTLE - WIDTH / 2, from: x, perfect }]
    setPile(next)
    announce(perfect ? 'Pile dessus !' : 'Posée !', true)
    if (next.length < CRATES) {
      setPhase('landing')
      later(() => setPhase('sliding'), LAND)
      return
    }
    // La pile touche l'étagère : Winnie grimpe, attrape le pot, et c'est gagné.
    setPhase('climbing')
    later(() => setGrabbed(true), LAND + CLIMB)
    later(() => {
      setPhase('done')
      onWin()
    }, LAND + CLIMB + GRAB)
  }

  const up = phase === 'climbing' || phase === 'done'
  const top = FLOOR + level * HEIGHT
  const left = CRATES - level
  const hint =
    phase === 'done'
      ? 'Il l’a !'
      : phase === 'climbing'
        ? 'Winnie grimpe…'
        : phase === 'missed'
          ? 'Elle a glissé. On recommence celle-là.'
          : level === 0
            ? 'Touche pour lâcher la caisse sur la palette.'
            : left === 1
              ? 'Plus qu’une caisse.'
              : `Encore ${['', '', 'deux', 'trois', 'quatre'][left]} caisses.`

  return (
    <>
      <div
        className="stack"
        role="button"
        tabIndex={0}
        aria-label="Lâcher la caisse"
        aria-disabled={up}
        data-phase={phase}
        data-level={level}
        data-target={target.toFixed(2)}
        onPointerDown={(event) => {
          if (event.pointerType === 'mouse' && event.button !== 0) return
          drop()
        }}
        onKeyDown={(event) => {
          if (event.key !== ' ' && event.key !== 'Enter') return
          event.preventDefault()
          if (!event.repeat) drop()
        }}
      >
        {/* L'étagère et son pot de miel. Une fois attrapé, le pot rejoint Winnie en haut de la pile. */}
        <div className="stack__shelf" />
        <span
          className="stack__pot"
          data-grabbed={grabbed}
          style={grabbed ? { left: cqw(target + 5.5), bottom: cqw(top - 0.5) } : undefined}
          aria-hidden="true"
        >
          🍯
        </span>

        <div className="stack__floor" />
        <div className="stack__pallet" />

        {/* Le repère en pointillés : c'est là qu'il faut poser la caisse. */}
        {!up && <div className="stack__ghost" style={{ left: cqw(target - WIDTH / 2), bottom: cqw(top) }} />}

        {pile.map((crate, index) => (
          <div
            key={index}
            className="stack__crate"
            data-state="placed"
            data-perfect={crate.perfect}
            style={
              {
                left: cqw(crate.x),
                bottom: cqw(FLOOR + index * HEIGHT),
                '--from': cqw(crate.from - crate.x),
              } as CSSProperties
            }
          />
        ))}

        {lost && (
          <div
            key={lost.id}
            className="stack__crate"
            data-state="lost"
            style={
              {
                left: cqw(lost.x),
                bottom: cqw(top + HOVER),
                '--side': lost.side,
                '--fall': cqw(top + HOVER - FLOOR),
              } as CSSProperties
            }
          />
        )}

        {phase === 'sliding' && (
          <div
            ref={slider}
            className="stack__crate"
            data-state="sliding"
            style={{ left: 0, bottom: cqw(top + HOVER) }}
          />
        )}

        {/* Winnie : en bas tant que la pile monte, puis tout en haut. */}
        <div
          className="stack__bear"
          data-up={up}
          style={up ? { left: cqw(target - 8.5), bottom: cqw(top - 1) } : undefined}
        >
          <div key={level} className="stack__hop" data-cheer={level > 0 && !up}>
            <Bear blink={phase === 'missed'} />
          </div>
        </div>

        {call && (
          <p key={call.id} className="stack__call" data-good={call.good} role="status">
            {call.text}
          </p>
        )}
      </div>

      <p className="stack__hint" aria-live="polite">
        {hint}
      </p>
      <p className="game__count">
        {level} / {CRATES}
      </p>
    </>
  )
}
