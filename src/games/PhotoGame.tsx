import { useEffect, useRef, useState } from 'react'
import { Bear, Cat } from './Bibs'
import type { GameProps } from './types'

/** Nombre de photos correctes à réussir. */
const GOAL = 3
/** Nombre de poses sur la pellicule : pour le décor, elle se recharge toute seule si on arrive au bout. */
const FILM = 27
/** Après chaque photo, l'image reste figée ce temps-là (en millisecondes), pour voir ce qu'on a pris. */
const FREEZE = 950

/** Un tic qui revient régulièrement : toutes les `every` ms, pendant `lasts` ms, à partir de `at`. */
type Cycle = { every: number; lasts: number; at: number }

/*
 * ✏️ Les réglages de difficulté : plus un tic dure (lasts) ou revient souvent (every), plus la photo est dure à réussir.
 * Les durées sont volontairement toutes différentes, pour que les bons moments ne reviennent pas en rythme.
 */
const HER_BLINK: Cycle = { every: 3000, lasts: 550, at: 1300 }
const HER_TONGUE: Cycle = { every: 6500, lasts: 850, at: 4200 }
const HIM_BLINK: Cycle = { every: 3900, lasts: 600, at: 2600 }
const HIM_TONGUE: Cycle = { every: 7700, lasts: 900, at: 6100 }
const HIM_OUT: Cycle = { every: 9500, lasts: 1500, at: 7600 }
const SHAKE: Cycle = { every: 11000, lasts: 500, at: 5200 }

const phaseOf = (time: number, cycle: Cycle) => (((time - cycle.at) % cycle.every) + cycle.every) % cycle.every
const during = (time: number, cycle: Cycle) => phaseOf(time, cycle) < cycle.lasts

/** De 0 (bien dans le cadre) à 1 (complètement sorti) : il glisse dehors, y reste, puis revient. */
function slideOut(time: number) {
  const phase = phaseOf(time, HIM_OUT)
  if (phase >= HIM_OUT.lasts) return 0
  const edge = Math.min(1, phase / 350, (HIM_OUT.lasts - phase) / 350)
  return edge * edge * (3 - 2 * edge)
}

type Look = { herBlink: boolean; herTongue: boolean; himBlink: boolean; himTongue: boolean; himOut: boolean; shake: boolean }

const lookAt = (time: number): Look => ({
  herBlink: during(time, HER_BLINK),
  herTongue: during(time, HER_TONGUE),
  himBlink: during(time, HIM_BLINK),
  himTongue: during(time, HIM_TONGUE),
  himOut: slideOut(time) > 0.3,
  shake: during(time, SHAKE),
})

/** Ce qui cloche sur la photo, ou null si elle est correcte. */
function verdictOf(look: Look) {
  if (look.himOut) return 'J’étais sorti du cadre'
  if (look.shake) return 'Flou : on a bougé'
  if (look.herBlink) return 'Tu as fermé les yeux'
  if (look.himBlink) return 'J’ai fermé les yeux'
  if (look.herTongue) return 'Tu tirais la langue'
  if (look.himTongue) return 'Je tirais la langue'
  return null
}

/**
 * « On n'a aucune photo correcte de nous deux » : dans le viseur, vous deux bougez, clignez des yeux
 * et faites des grimaces, chacun à son rythme. Il faut déclencher au moment où tout va bien.
 * Chaque photo ratée dit pourquoi ; trois photos correctes et c'est gagné. On ne peut pas perdre.
 */
export function PhotoGame({ onWin }: GameProps) {
  const herRef = useRef<HTMLSpanElement>(null)
  const himRef = useRef<HTMLSpanElement>(null)
  const startedAt = useRef(performance.now())
  /** L'instant affiché pendant qu'on regarde la photo qu'on vient de prendre (l'horloge, elle, continue). */
  const frozenAt = useRef<number | null>(null)
  const shown = useRef('')
  const timers = useRef<number[]>([])
  const [look, setLook] = useState<Look>(() => lookAt(0))
  const [good, setGood] = useState(0)
  const [film, setFilm] = useState(FILM)
  /** Le résultat de la dernière photo, affiché pendant que l'image est figée. */
  const [shot, setShot] = useState<{ id: number; verdict: string | null } | null>(null)
  const [busy, setBusy] = useState(false)
  const done = good >= GOAL

  // Les deux têtes sont déplacées image par image, sans repasser par React ;
  // React n'est prévenu que lorsqu'une expression change.
  useEffect(() => {
    let frame = 0
    const tick = (now: number) => {
      const time = frozenAt.current ?? now - startedAt.current
      const her = herRef.current
      const him = himRef.current
      if (her) {
        her.style.transform = `translate(${5 * Math.sin(time / 900)}px, ${3 * Math.sin(time / 700)}px) rotate(${2.5 * Math.sin(time / 1300)}deg)`
      }
      if (him) {
        him.style.transform = `translate(calc(${6 * Math.sin(time / 1100 + 1)}px + ${slideOut(time) * 250}%), ${3 * Math.sin(time / 800)}px) rotate(${-2.5 * Math.sin(time / 1500)}deg)`
      }
      const next = lookAt(time)
      const key = JSON.stringify(next)
      if (key !== shown.current) {
        shown.current = key
        setLook(next)
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])

  const later = (action: () => void, delay: number) => {
    timers.current.push(window.setTimeout(action, delay))
  }

  const shoot = () => {
    if (busy || done) return
    const time = performance.now() - startedAt.current
    const verdict = verdictOf(lookAt(time))
    const total = verdict ? good : good + 1
    frozenAt.current = time
    setBusy(true)
    setShot({ id: time, verdict })
    setGood(total)
    setFilm((left) => (left <= 1 ? FILM : left - 1))

    if (total >= GOAL) {
      // La dernière bonne photo reste à l'écran.
      later(onWin, 900)
      return
    }
    later(() => {
      // Le temps a continué de passer pendant qu'on regardait la photo : la scène reprend plus loin,
      // pour qu'on ne puisse pas reprendre trois fois le même bon moment.
      frozenAt.current = null
      setShot(null)
      setBusy(false)
    }, FREEZE)
  }

  const hint = done
    ? 'Trois photos correctes. Enfin !'
    : good === 0
      ? 'Déclenche quand on sourit tous les deux'
      : good === GOAL - 1
        ? 'Plus qu’une !'
        : 'Encore deux comme ça'

  return (
    <>
      <div className="photo">
        <div
          className="photo__view"
          data-ok={verdictOf(look) === null}
          data-shake={look.shake && !busy}
          onPointerDown={shoot}
          onContextMenu={(event) => event.preventDefault()}
        >
          <span className="photo__face photo__face--her" ref={herRef} aria-hidden="true">
            <Cat blink={look.herBlink} tongue={look.herTongue} />
          </span>
          <span className="photo__face photo__face--him" ref={himRef} aria-hidden="true">
            <Bear blink={look.himBlink} tongue={look.himTongue} />
          </span>

          <span className="photo__marks" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
          </span>
          {shot && <span key={shot.id} className="photo__flash" aria-hidden="true" />}
          {shot && (
            <p key={`verdict-${shot.id}`} className="photo__call" data-good={shot.verdict === null} role="status">
              {shot.verdict ?? 'Correcte !'}
            </p>
          )}
        </div>

        <div className="photo__controls">
          <p className="photo__film" aria-label={`${film} poses restantes`}>
            <strong>{film}</strong>
            <span aria-hidden="true">poses</span>
          </p>
          <button
            type="button"
            className="photo__shutter"
            data-busy={busy}
            aria-label="Prendre la photo"
            aria-disabled={busy}
            onClick={shoot}
          />
          <span className="photo__wheel" aria-hidden="true" />
        </div>
      </div>

      <div className="photo-prints">
        {Array.from({ length: GOAL }, (_, index) => (
          <span key={index} className="photo-prints__slot" data-filled={index < good}>
            {index < good && (
              <span className="photo-prints__print" aria-hidden="true">
                <span>
                  <Cat />
                  <Bear />
                </span>
              </span>
            )}
          </span>
        ))}
        <p className="game__count" aria-live="polite">
          {good} / {GOAL}
        </p>
      </div>

      <p className="photo__hint">{hint}</p>
    </>
  )
}
