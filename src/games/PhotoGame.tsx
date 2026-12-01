import { useEffect, useRef, useState } from 'react'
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

type FaceProps = { blink?: boolean; tongue?: boolean }

/** Les yeux : ouverts, fermés (un trait), ou plissés pendant la grimace. */
function Eyes({ left, right, y, blink, tongue }: FaceProps & { left: number; right: number; y: number }) {
  const ink = '#2b1a22'
  if (tongue) {
    return (
      <g fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <path d={`M${left - 3} ${y - 3.4}l5.4 3.4l-5.4 3.4`} />
        <path d={`M${right + 3} ${y - 3.4}l-5.4 3.4l5.4 3.4`} />
      </g>
    )
  }
  if (blink) {
    return (
      <g fill="none" stroke={ink} strokeWidth="2.6" strokeLinecap="round">
        <path d={`M${left - 4.4} ${y + 0.6}h8.8`} />
        <path d={`M${right - 4.4} ${y + 0.6}h8.8`} />
      </g>
    )
  }
  return (
    <g>
      <ellipse cx={left} cy={y} rx="3.1" ry="3.7" fill={ink} />
      <ellipse cx={right} cy={y} rx="3.1" ry="3.7" fill={ink} />
      <circle cx={left + 1} cy={y - 1.3} r="1" fill="#fff" />
      <circle cx={right + 1} cy={y - 1.3} r="1" fill="#fff" />
    </g>
  )
}

/** Elle : « mon chat », avec ses bouclettes entre les oreilles. */
function Cat({ blink, tongue }: FaceProps) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M11 25L14 5L30 15Z" fill="#f3dfbf" stroke="#d6bb8e" strokeWidth="1" strokeLinejoin="round" />
      <path d="M53 25L50 5L34 15Z" fill="#f3dfbf" stroke="#d6bb8e" strokeWidth="1" strokeLinejoin="round" />
      <path d="M15.5 19L16.8 10L23.5 15Z" fill="#efa9a3" />
      <path d="M48.5 19L47.2 10L40.5 15Z" fill="#efa9a3" />
      <ellipse cx="32" cy="37" rx="24" ry="21.5" fill="#f6e5c9" stroke="#d6bb8e" strokeWidth="1" />
      <g fill="#ecd3a8" stroke="#cfae78" strokeWidth="1">
        <circle cx="26" cy="15.5" r="4.2" />
        <circle cx="38" cy="15.5" r="4.2" />
        <circle cx="32" cy="12.5" r="4.6" />
      </g>
      <circle cx="18.5" cy="42" r="4.2" fill="#f2a59c" opacity="0.5" />
      <circle cx="45.5" cy="42" r="4.2" fill="#f2a59c" opacity="0.5" />
      <Eyes left={23.5} right={40.5} y={34.5} blink={blink} tongue={tongue} />
      <path d="M30 40.5h4l-2 2.4Z" fill="#e58f8a" />
      {tongue ? (
        <>
          <path d="M26.5 45.5q5.5 3 11 0" fill="none" stroke="#7a5236" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M28.6 46.6q3.4 1.4 6.8 0v4.6a3.4 3.4 0 0 1-6.8 0Z" fill="#ec6f80" />
        </>
      ) : (
        <path d="M26.5 45q2.8 3.6 5.5 0q2.7 3.6 5.5 0" fill="none" stroke="#7a5236" strokeWidth="1.8" strokeLinecap="round" />
      )}
      <g stroke="#cfae78" strokeWidth="1" strokeLinecap="round">
        <path d="M10 39.5l-7-1.5M10 43.5l-7 1.5M54 39.5l7-1.5M54 43.5l7 1.5" />
      </g>
    </svg>
  )
}

/** Lui : Winnie, un ours avec son petit haut rouge. */
function Bear({ blink, tongue }: FaceProps) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <path d="M13 53q19 12 38 0v11h-38Z" fill="#96303a" />
      <circle cx="13.5" cy="16.5" r="9" fill="#c98a3d" />
      <circle cx="50.5" cy="16.5" r="9" fill="#c98a3d" />
      <circle cx="13.5" cy="16.5" r="4.6" fill="#ecc079" />
      <circle cx="50.5" cy="16.5" r="4.6" fill="#ecc079" />
      <circle cx="32" cy="35" r="24" fill="#dba04e" />
      <ellipse cx="32" cy="43.5" rx="11.5" ry="9.5" fill="#f5dcae" />
      <Eyes left={22.5} right={41.5} y={31} blink={blink} tongue={tongue} />
      <ellipse cx="32" cy="38.8" rx="4.2" ry="3.1" fill="#4a2a12" />
      {tongue ? (
        <>
          <path d="M26.5 45.5q5.5 3 11 0" fill="none" stroke="#4a2a12" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M28.6 46.6q3.4 1.4 6.8 0v4.4a3.4 3.4 0 0 1-6.8 0Z" fill="#ec6f80" />
        </>
      ) : (
        <path d="M26.5 45q5.5 5 11 0" fill="none" stroke="#4a2a12" strokeWidth="1.8" strokeLinecap="round" />
      )}
    </svg>
  )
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
