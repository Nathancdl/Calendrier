import { useEffect, useRef, useState } from 'react'
import { Bear } from './Bibs'

type Item = { id: string; emoji: string; label: string; ask: string }

/** ✏️ Ce que les petites réclament, et qui s'en occupe. */
const TRAYS: { who: string; items: Item[] }[] = [
  {
    who: 'Mamie',
    items: [
      { id: 'doudou', emoji: '🧸', label: 'Doudou', ask: 'Mon doudou\u00a0!' },
      { id: 'histoire', emoji: '📖', label: 'Histoire', ask: 'Encore une histoire' },
      { id: 'bisou', emoji: '😘', label: 'Bisou', ask: 'Un bisou\u00a0!' },
    ],
  },
  {
    who: 'Papi',
    items: [
      { id: 'eau', emoji: '💧', label: 'Verre d’eau', ask: 'J’ai soif' },
      { id: 'veilleuse', emoji: '💡', label: 'Veilleuse', ask: 'Il fait tout noir' },
      { id: 'pipi', emoji: '🚽', label: 'Pipi', ask: 'J’ai envie de faire pipi' },
    ],
  },
]
const ITEMS = TRAYS.flatMap((tray) => tray.items)

const GIRLS = [
  { name: 'La grande', bow: '🎀' },
  { name: 'La petite', bow: '🌸' },
]

/** Demandes à satisfaire avant que chacune s'endorme. */
const STARS = 4
/** Au bout de ce temps sans réponse, elle se réveille un peu (elle perd une étoile). */
const PATIENCE = 9000

/** La sortie : vitesse (% par seconde), et le rythme des réveils, en millisecondes. */
const WALK_SPEED = 20
const QUIET: [number, number] = [1500, 2600]
const CREAK = 900
const AWAKE = 1500
const STEP_BACK = 25

type Girl = { stars: number; want: string | null; last: string | null; at: number; late: boolean }
type Watch = 'quiet' | 'creak' | 'awake'
type Phase = 'beds' | 'exit' | 'out'

const between = (min: number, max: number) => min + Math.random() * (max - min)

/** Coucher les deux petites, puis quitter la chambre sur la pointe des pieds. */
export function NightGame({ onWin }: { onWin: () => void }) {
  const [phase, setPhase] = useState<Phase>('beds')
  const [girls, setGirls] = useState<Girl[]>(() =>
    GIRLS.map((_, index) => ({ stars: 0, want: null, last: null, at: performance.now() + 700 + index * 1100, late: false })),
  )
  const girlsRef = useRef(girls)
  const [hint, setHint] = useState('Donnez-leur ce qu’elles réclament.')
  const [walk, setWalk] = useState(0)
  const [watch, setWatch] = useState<Watch>('quiet')
  const [caught, setCaught] = useState(false)
  const holding = useRef(false)

  const update = (next: Girl[]) => {
    girlsRef.current = next
    setGirls(next)
  }

  // Les demandes tombent chacune leur tour, jamais la même chose pour les deux en même temps.
  useEffect(() => {
    if (phase !== 'beds') return
    const timer = window.setInterval(() => {
      const now = performance.now()
      let changed = false
      const next = girlsRef.current.map((girl) => ({ ...girl }))
      next.forEach((girl, index) => {
        if (girl.stars >= STARS) return
        if (!girl.want && now >= girl.at) {
          const taken = next[1 - index].want
          const choices = ITEMS.filter((item) => item.id !== taken && item.id !== girl.last)
          girl.want = choices[Math.floor(Math.random() * choices.length)].id
          girl.at = now
          girl.late = false
          changed = true
        } else if (girl.want && now - girl.at > PATIENCE) {
          girl.stars = Math.max(0, girl.stars - 1)
          girl.at = now
          girl.late = true
          changed = true
        }
      })
      if (changed) update(next)
    }, 150)
    return () => window.clearInterval(timer)
  }, [phase])

  const asleep = girls.every((girl) => girl.stars >= STARS)
  useEffect(() => {
    if (phase !== 'beds' || !asleep) return
    const timer = window.setTimeout(() => setPhase('exit'), 1200)
    return () => window.clearTimeout(timer)
  }, [phase, asleep])

  const give = (item: Item) => {
    if (phase !== 'beds' || asleep) return
    const index = girlsRef.current.findIndex((girl) => girl.want === item.id)
    if (index < 0) {
      setHint('Personne n’a demandé ça.')
      return
    }
    const next = girlsRef.current.map((girl, i) =>
      i === index
        ? { stars: girl.stars + 1, want: null, last: item.id, at: performance.now() + between(700, 1300), late: false }
        : girl,
    )
    update(next)
    setHint(
      next.every((girl) => girl.stars >= STARS)
        ? 'Chuuut… elles dorment.'
        : next[index].stars >= STARS
          ? `${GIRLS[index].name} dort. Plus qu’une.`
          : 'Merci\u00a0!',
    )
  }

  // La sortie : on avance tant que le bouton est tenu, sauf quand une petite ouvre les yeux.
  useEffect(() => {
    if (phase !== 'exit') return
    let frame = 0
    let last = performance.now()
    let position = 0
    let state: Watch = 'quiet'
    let until = last + between(...QUIET)
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (now >= until) {
        state = state === 'quiet' ? 'creak' : state === 'creak' ? 'awake' : 'quiet'
        until = now + (state === 'quiet' ? between(...QUIET) : state === 'creak' ? CREAK : AWAKE)
        setWatch(state)
        if (state !== 'awake') setCaught(false)
      }
      if (holding.current) {
        if (state === 'awake') {
          // Repérés : on recule un peu, et il faut relâcher avant de repartir.
          holding.current = false
          position = Math.max(0, position - STEP_BACK)
          setCaught(true)
        } else {
          position = Math.min(100, position + WALK_SPEED * dt)
        }
        setWalk(position)
        if (position >= 100) {
          setPhase('out')
          return
        }
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phase])

  useEffect(() => {
    if (phase !== 'out') return
    const timer = window.setTimeout(onWin, 2600)
    return () => window.clearTimeout(timer)
  }, [phase, onWin])

  const release = () => {
    holding.current = false
  }

  const exitHint = caught
    ? '«\u00a0Mamie\u00a0? Papi\u00a0?\u00a0» Raté, on recule.'
    : watch === 'awake'
      ? 'Elles ouvrent les yeux\u00a0: on ne bouge plus.'
      : watch === 'creak'
        ? 'Crac… lâchez\u00a0!'
        : 'Restez appuyés pour avancer. Lâchez si ça craque.'

  return (
    <div className="night" data-phase={phase}>
      <div className="night__room">
        <span className="night__moon" aria-hidden="true">
          🌙
        </span>
        <div className="night__beds">
          {girls.map((girl, index) => {
            const item = ITEMS.find((candidate) => candidate.id === girl.want)
            const eyesOpen = phase === 'beds' ? girl.stars < STARS : phase === 'exit' && watch === 'awake'
            return (
              <div key={GIRLS[index].name} className="night__girl">
                <div className="night__bubble" data-late={girl.late} aria-live="polite">
                  {phase === 'beds' && item && <span key={item.id}>{item.ask}</span>}
                  {(phase === 'exit' || girl.stars >= STARS) && !eyesOpen && <span>Zzz…</span>}
                </div>
                <div className="night__bed">
                  <div className="night__head">
                    <Bear blink={!eyesOpen} />
                    <span className="night__bow" aria-hidden="true">
                      {GIRLS[index].bow}
                    </span>
                  </div>
                  <div className="night__blanket">{GIRLS[index].name}</div>
                </div>
                {phase === 'beds' && (
                  <div className="night__stars" role="img" aria-label={`${girl.stars} étoiles sur ${STARS}`}>
                    {Array.from({ length: STARS }, (_, star) => (
                      <span key={star} data-lit={star < girl.stars}>
                        ⭐️
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
        {phase !== 'beds' && (
          <>
            <span className="night__door" aria-hidden="true">
              🚪
            </span>
            <div className="night__walk" style={{ left: `${14 + walk * 0.66}%` }}>
              <Grandparent kind="mamie" />
              <Grandparent kind="papi" />
            </div>
          </>
        )}
        {phase === 'out' && <p className="night__end">Elles dorment. Le 13 février, c’est vous qui sortez.</p>}
      </div>

      {phase === 'beds' && (
        <>
          <p className="night__hint" aria-live="polite">
            {hint}
          </p>
          {TRAYS.map((tray) => (
            <div key={tray.who} className="night__tray">
              <span className="night__who">{tray.who}</span>
              {tray.items.map((item) => (
                <button key={item.id} type="button" className="night__item" onClick={() => give(item)}>
                  <span aria-hidden="true">{item.emoji}</span>
                  {item.label}
                </button>
              ))}
            </div>
          ))}
        </>
      )}

      {phase === 'exit' && (
        <>
          <p className="night__hint" data-alert={watch !== 'quiet'} aria-live="polite">
            {exitHint}
          </p>
          <button
            type="button"
            className="button night__hold"
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              holding.current = true
            }}
            onPointerUp={release}
            onPointerCancel={release}
            onLostPointerCapture={release}
            onContextMenu={(event) => event.preventDefault()}
            onKeyDown={(event) => {
              if (!event.repeat && (event.key === ' ' || event.key === 'Enter')) holding.current = true
            }}
            onKeyUp={release}
            onBlur={release}
          >
            Sur la pointe des pieds
          </button>
        </>
      )}
    </div>
  )
}

/** Mamie et papi, en ours : elle a un chignon et des lunettes, lui une moustache et une casquette. */
function Grandparent({ kind }: { kind: 'mamie' | 'papi' }) {
  return (
    <span aria-hidden="true">
      <Bear />
      <svg className="night__extra" viewBox="0 0 64 64">
        {kind === 'mamie' ? (
          <>
            <circle cx="32" cy="8" r="7.5" fill="#e6e1dc" />
            <g fill="none" stroke="#2b1a22" strokeWidth="2">
              <circle cx="22.5" cy="31" r="7" />
              <circle cx="41.5" cy="31" r="7" />
              <path d="M29.5 31h5" />
            </g>
          </>
        ) : (
          <>
            <path d="M12 20q20-18 40 0l8 3q-3 4-10 2.5q-18-6-37 0Z" fill="#5b6472" />
            <path d="M32 43q-4-3-9 1.5q4 3 9 0q5 3 9 0q-5-4.5-9-1.5Z" fill="#e6e1dc" />
          </>
        )}
      </svg>
    </span>
  )
}
