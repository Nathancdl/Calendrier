import { useEffect, useRef, useState, type PointerEvent } from 'react'

/** Gouttes à attraper pour remplir la bouteille. */
const TARGET = 12
/** La position des érables et de leur bec, en % de la largeur. */
const TREES = [17, 50, 83]
/** Un érable donne deux gouttes, puis se repose : il faut changer d'arbre et bouger la bouteille. */
const DROPS_PER_TREE = 2
const REST_TIME = 2400
/** Trajet d'une goutte, en % de la hauteur, et sa vitesse (% par seconde). */
const DROP_TOP = 43
const BOTTLE_MOUTH = 71
const DROP_END = 97
const DROP_SPEED = 25
/** Écart accepté entre la goutte et le goulot, en % de la largeur. */
const REACH = 11

type Drop = { id: number; x: number; y: number }
type Pop = { id: number; x: number; y: number; text: string; bad: boolean }
type Phase = 'intro' | 'playing' | 'full'

const clamp = (x: number) => Math.min(90, Math.max(10, x))

/** Remplir la bouteille de sirop qu'ils devaient rapporter : l'un tape les érables, l'autre tient la bouteille. */
export function SyrupGame({ onWin }: { onWin: () => void }) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [caught, setCaught] = useState(0)
  const [drops, setDrops] = useState<Drop[]>([])
  const [pops, setPops] = useState<Pop[]>([])
  const [bottle, setBottle] = useState(50)
  const [sap, setSap] = useState(() => TREES.map(() => DROPS_PER_TREE))
  const zoneRef = useRef<HTMLDivElement>(null)
  const dropsRef = useRef<Drop[]>([])
  const bottleRef = useRef(50)
  const sapRef = useRef(sap)
  const nextId = useRef(0)
  const rests = useRef<number[]>([])

  useEffect(() => {
    const timers = rests.current
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [])

  useEffect(() => {
    if (phase !== 'playing') return
    let frame = 0
    let last = performance.now()
    let count = 0
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const falling: Drop[] = []
      const events: Pop[] = []
      for (const drop of dropsRef.current) {
        const y = drop.y + DROP_SPEED * dt
        const crossing = drop.y < BOTTLE_MOUTH && y >= BOTTLE_MOUTH
        if (crossing && Math.abs(drop.x - bottleRef.current) <= REACH) {
          count += 1
          events.push({ id: nextId.current++, x: drop.x, y: BOTTLE_MOUTH - 6, text: '+1', bad: false })
        } else if (y >= DROP_END) {
          events.push({ id: nextId.current++, x: drop.x, y: DROP_END - 8, text: 'Osti\u00a0!', bad: true })
        } else {
          falling.push({ ...drop, y })
        }
      }
      if (dropsRef.current.length) setDrops(falling)
      dropsRef.current = falling
      if (events.length) {
        setPops((list) => [...list.slice(-5), ...events])
        setCaught(Math.min(count, TARGET))
      }
      if (count >= TARGET) {
        dropsRef.current = []
        setDrops([])
        setPhase('full')
        return
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [phase])

  useEffect(() => {
    if (phase !== 'full') return
    const timer = window.setTimeout(onWin, 1500)
    return () => window.clearTimeout(timer)
  }, [phase, onWin])

  const updateSap = (index: number, value: number) => {
    sapRef.current = sapRef.current.map((left, i) => (i === index ? value : left))
    setSap(sapRef.current)
  }

  const tap = (index: number) => {
    const left = sapRef.current[index]
    if (phase !== 'playing' || left <= 0) return
    dropsRef.current = [...dropsRef.current, { id: nextId.current++, x: TREES[index], y: DROP_TOP }]
    updateSap(index, left - 1)
    if (left === 1) rests.current.push(window.setTimeout(() => updateSap(index, DROPS_PER_TREE), REST_TIME))
  }

  const moveTo = (x: number) => {
    bottleRef.current = clamp(x)
    setBottle(bottleRef.current)
  }

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const zone = zoneRef.current?.getBoundingClientRect()
    if (zone) moveTo(((event.clientX - zone.left) / zone.width) * 100)
  }

  if (phase === 'intro') {
    return (
      <div className="syrup-intro">
        <p className="syrup__story">
          Chloé et Nathan ont fini le sirop d’érable. Vous deviez leur en rapporter du Canada.
        </p>
        <Bottle level={0} />
        <ol className="syrup__steps">
          <li>Tapez sur un érable&nbsp;: une goutte tombe.</li>
          <li>Glissez la bouteille juste en dessous.</li>
          <li>Douze gouttes, et elle est pleine.</li>
        </ol>
        <button type="button" className="button" onClick={() => setPhase('playing')}>
          La remplir
        </button>
      </div>
    )
  }

  return (
    <div className="syrup" data-phase={phase}>
      <p className="catch__score" aria-live="polite">
        🍁 {caught} / {TARGET}
      </p>

      {TREES.map((x, index) => (
        <button
          key={x}
          type="button"
          className="syrup__tree"
          data-resting={sap[index] === 0}
          style={{ left: `${x}%` }}
          aria-label={`Taper l’érable ${index + 1}`}
          onPointerDown={(event) => {
            event.preventDefault()
            tap(index)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') tap(index)
          }}
        >
          <Maple />
        </button>
      ))}

      <div
        ref={zoneRef}
        className="syrup__zone"
        role="slider"
        tabIndex={0}
        aria-label="Déplacer la bouteille"
        aria-valuemin={10}
        aria-valuemax={90}
        aria-valuenow={Math.round(bottle)}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          follow(event)
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) follow(event)
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') moveTo(bottleRef.current - 8)
          if (event.key === 'ArrowRight') moveTo(bottleRef.current + 8)
        }}
      >
        <div className="syrup__bottle" style={{ left: `${bottle}%` }}>
          <Bottle level={caught / TARGET} />
        </div>
      </div>

      {drops.map((drop) => (
        <span key={drop.id} className="syrup__drop" style={{ left: `${drop.x}%`, top: `${drop.y}%` }} />
      ))}
      {pops.map((pop) => (
        <span
          key={pop.id}
          className="catch__pop"
          data-bad={pop.bad}
          style={{ left: `${pop.x}%`, top: `${pop.y}%` }}
          onAnimationEnd={() => setPops((list) => list.filter((other) => other.id !== pop.id))}
        >
          {pop.text}
        </span>
      ))}
      {phase === 'full' && <p className="syrup__done">Voilà, c’était pas si compliqué.</p>}
    </div>
  )
}

/** Un érable rouge avec son bec et son petit toit de neige. */
function Maple() {
  return (
    <svg viewBox="0 0 80 124" aria-hidden="true">
      <path d="M34 62h12l3 62H31Z" fill="#6b4630" />
      <g className="syrup__leaves">
        <circle cx="24" cy="44" r="20" fill="#b23a2e" />
        <circle cx="56" cy="44" r="20" fill="#a83329" />
        <circle cx="40" cy="26" r="23" fill="#c94a35" />
        <circle cx="40" cy="50" r="18" fill="#c04331" />
      </g>
      <path d="M36 96h11q4 0 4 4v5h-5v-3H36Z" fill="#dfe4ee" stroke="#8f98ab" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  )
}

/** La bouteille de sirop ; level va de 0 (vide) à 1 (pleine). */
function Bottle({ level }: { level: number }) {
  const height = 48 * level
  return (
    <svg className="syrup__glass" viewBox="0 0 48 76" aria-hidden="true">
      <path d="M18 4h12v14q12 5 12 17v32q0 6-6 6H12q-6 0-6-6V35q0-12 12-17Z" fill="#fff6e2" fillOpacity="0.9" />
      <clipPath id="syrup-glass">
        <path d="M18 4h12v14q12 5 12 17v32q0 6-6 6H12q-6 0-6-6V35q0-12 12-17Z" />
      </clipPath>
      <rect className="syrup__level" x="6" y={73 - height} width="36" height={height} fill="#b5651d" clipPath="url(#syrup-glass)" />
      <path
        d="M18 4h12v14q12 5 12 17v32q0 6-6 6H12q-6 0-6-6V35q0-12 12-17Z"
        fill="none"
        stroke="#8c5a2b"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <rect x="12" y="41" width="24" height="20" rx="3" fill="#f4e8d2" stroke="#8c5a2b" strokeWidth="1" />
      <text x="24" y="56" textAnchor="middle" fontSize="13">
        🍁
      </text>
    </svg>
  )
}
