import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'

/*
 * Nuit à la citadelle : fouiller les souterrains à la lampe pour trouver quatre signes gravés,
 * puis remettre en place le plan de la citadelle sur la porte ronde. Tout est dessiné ici.
 */

type Step = 'intro' | 'tunnel' | 'door' | 'dawn'

const ring = (cx: number, cy: number, r: number) =>
  `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`

/** Les quatre signes, dans un carré de 48, et leur place sur le mur (le mur fait 1000 × 380). */
const SIGNS = [
  { name: 'l’étoile', x: 150, y: 128, d: 'M24 4L29 17L43 16L32 25L38 39L24 31L10 39L16 25L5 16L19 17Z' },
  { name: 'le fleuve', x: 392, y: 232, d: 'M4 16q5-8 10 0t10 0t10 0t10 0M4 26q5-8 10 0t10 0t10 0t10 0M4 36q5-8 10 0t10 0t10 0t10 0' },
  {
    name: 'la vigne',
    x: 632,
    y: 118,
    d: [[14, 20], [24, 20], [34, 20], [19, 29], [29, 29], [24, 38]].map(([x, y]) => ring(x, y, 4.4)).join('') + 'M24 15V7q6-4 11 0',
  },
  { name: 'la clé', x: 884, y: 214, d: `${ring(14, 24, 8)}M22 24H44M36 24v7M43 24v6` },
]

/** Clôt chaque étape en laissant le temps de lire. */
const TUNNEL_END = 2000
const DOOR_END = 1500
const DAWN_END = 3600

export function CitadelGame({ onWin }: { onWin: () => void }) {
  const [step, setStep] = useState<Step>('intro')
  const toDoor = useCallback(() => setStep('door'), [])
  const toDawn = useCallback(() => setStep('dawn'), [])

  useEffect(() => {
    if (step !== 'dawn') return
    const timer = window.setTimeout(onWin, DAWN_END)
    return () => window.clearTimeout(timer)
  }, [step, onWin])

  if (step === 'intro') {
    return (
      <div className="citadel citadel--intro">
        <Skyline night />
        <p className="citadel__time">Blaye, 23 h 47</p>
        <p className="citadel__line">Vous passez devant toute l’année.</p>
        <p className="citadel__line">Cette nuit, une grille est restée ouverte.</p>
        <button type="button" className="button citadel__button" onClick={() => setStep('tunnel')}>
          Allumer la lampe
        </button>
      </div>
    )
  }
  if (step === 'tunnel') return <Tunnel onDone={toDoor} />
  if (step === 'door') return <RoundDoor onDone={toDawn} />
  return (
    <div className="citadel citadel--dawn">
      <Skyline />
      <p className="citadel__verdict">Ça, c’était l’échauffement.</p>
      <p className="citadel__line">Le vrai mystère se joue là-haut, en plein jour.</p>
    </div>
  )
}

/* ---------- 1. Les souterrains ---------- */

const WORLD_W = 1000
const WORLD_H = 380
const LAMP = 92
/** Il faut éclairer un signe un court instant pour le réveiller. */
const REACH = 40
const DWELL = 0.4
const PAN_SPEED = 260

/** Des yeux dans le noir, qui s'éteignent quand la lampe approche. */
const EYES = [
  { x: 268, y: 262, gap: 11 },
  { x: 520, y: 92, gap: 8 },
  { x: 770, y: 268, gap: 12 },
]

/** Un hasard toujours identique : le mur est le même à chaque partie. */
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
}

function paintWall(scale: number) {
  const canvas = document.createElement('canvas')
  canvas.width = WORLD_W * scale
  canvas.height = WORLD_H * scale
  const g = canvas.getContext('2d')
  if (!g) return canvas
  g.scale(scale, scale)
  const random = seeded(4247)

  // Les pierres blondes, rangée par rangée.
  g.fillStyle = '#4a3a28'
  g.fillRect(0, 0, WORLD_W, WORLD_H)
  const rowHeight = 30
  for (let row = 0; row * rowHeight < 312; row++) {
    let x = -random() * 50
    while (x < WORLD_W) {
      const width = 42 + random() * 46
      const light = 50 + random() * 15
      g.fillStyle = `hsl(${34 + random() * 8} ${26 + random() * 14}% ${light}%)`
      g.beginPath()
      g.roundRect(x + 1.5, row * rowHeight + 1.5, width - 3, rowHeight - 3, 4)
      g.fill()
      g.fillStyle = 'rgba(255, 244, 214, 0.22)'
      g.fillRect(x + 4, row * rowHeight + 3, width - 9, 1.6)
      g.fillStyle = 'rgba(40, 26, 14, 0.28)'
      g.fillRect(x + 4, row * rowHeight + rowHeight - 5, width - 9, 2)
      for (let speck = 0; speck < 7; speck++) {
        g.fillStyle = `rgba(50, 34, 18, ${0.1 + random() * 0.2})`
        g.fillRect(x + 4 + random() * (width - 9), row * rowHeight + 4 + random() * (rowHeight - 9), 1 + random() * 2, 1 + random() * 1.5)
      }
      x += width
    }
  }

  // Le sol pavé.
  g.fillStyle = '#33281c'
  g.fillRect(0, 312, WORLD_W, WORLD_H - 312)
  for (let row = 0; row < 3; row++) {
    for (let x = -20 + row * 11; x < WORLD_W; x += 34 + random() * 14) {
      g.fillStyle = `hsl(32 16% ${32 + random() * 12}%)`
      g.beginPath()
      g.ellipse(x + 16, 325 + row * 21, 17, 9, 0, 0, Math.PI * 2)
      g.fill()
    }
  }

  // Les voûtes : un arc de pierres taillées entre deux piliers.
  for (let bay = 0; bay < 4; bay++) {
    const left = bay * 250
    g.fillStyle = 'rgba(24, 15, 8, 0.62)'
    g.beginPath()
    g.rect(left, 0, 250, 130)
    g.moveTo(left + 226, 130)
    g.arc(left + 125, 130, 101, 0, Math.PI, true)
    g.closePath()
    g.fill('evenodd')
    for (let block = 0; block < 13; block++) {
      const angle = Math.PI + (block / 13) * Math.PI
      const next = Math.PI + ((block + 1) / 13) * Math.PI - 0.025
      g.fillStyle = `hsl(37 30% ${60 + random() * 10}%)`
      g.beginPath()
      g.arc(left + 125, 130, 116, angle, next)
      g.arc(left + 125, 130, 98, next, angle, true)
      g.closePath()
      g.fill()
    }
  }
  for (let pillar = 0; pillar <= 4; pillar++) {
    const x = pillar * 250
    const shade = g.createLinearGradient(x - 24, 0, x + 24, 0)
    shade.addColorStop(0, '#6f5a3c')
    shade.addColorStop(0.45, '#c3a878')
    shade.addColorStop(1, '#5b482f')
    g.fillStyle = shade
    g.fillRect(x - 22, 128, 44, 184)
    g.fillRect(x - 28, 120, 56, 12)
    g.fillRect(x - 28, 302, 56, 12)
    g.fillStyle = 'rgba(40, 26, 14, 0.4)'
    for (let y = 164; y < 300; y += 34) g.fillRect(x - 22, y, 44, 2)
  }

  // Un tonneau, des boulets, une caisse : on est à Blaye, dans une place forte.
  const barrel = (x: number, y: number) => {
    const wood = g.createLinearGradient(x - 26, 0, x + 26, 0)
    wood.addColorStop(0, '#4a2c17')
    wood.addColorStop(0.5, '#9a6234')
    wood.addColorStop(1, '#442814')
    g.fillStyle = wood
    g.beginPath()
    g.moveTo(x - 20, y - 62)
    g.quadraticCurveTo(x - 32, y - 31, x - 20, y)
    g.lineTo(x + 20, y)
    g.quadraticCurveTo(x + 32, y - 31, x + 20, y - 62)
    g.closePath()
    g.fill()
    g.strokeStyle = '#2a2523'
    g.lineWidth = 4
    for (const dy of [-50, -12]) {
      g.beginPath()
      g.moveTo(x - 25, y + dy)
      g.quadraticCurveTo(x, y + dy + 5, x + 25, y + dy)
      g.stroke()
    }
  }
  barrel(300, 326)
  barrel(346, 334)
  barrel(948, 330)
  for (const [x, y] of [[560, 330], [582, 330], [604, 330], [571, 312], [593, 312], [582, 294]]) {
    const ball = g.createRadialGradient(x - 4, y - 5, 1, x, y, 12)
    ball.addColorStop(0, '#9aa0a8')
    ball.addColorStop(1, '#23262b')
    g.fillStyle = ball
    g.beginPath()
    g.arc(x, y, 11, 0, Math.PI * 2)
    g.fill()
  }

  // Les signes, gravés en creux : une ombre, puis une arête claire.
  g.lineCap = 'round'
  g.lineJoin = 'round'
  for (const sign of SIGNS) {
    const path = new Path2D(sign.d)
    g.save()
    g.translate(sign.x - 24, sign.y - 24)
    g.lineWidth = 3.4
    g.strokeStyle = 'rgba(255, 246, 220, 0.75)'
    g.translate(1.2, 1.4)
    g.stroke(path)
    g.translate(-1.2, -1.4)
    g.strokeStyle = '#2e1f10'
    g.stroke(path)
    g.restore()
  }
  return canvas
}

function Tunnel({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  /** La lampe, en fraction de la fenêtre (0 à 1). */
  const lamp = useRef({ x: 0.5, y: 0.62 })
  const [found, setFound] = useState<number[]>([])
  const complete = found.length === SIGNS.length

  useEffect(() => {
    if (!complete) return
    const timer = window.setTimeout(onDone, TUNNEL_END)
    return () => window.clearTimeout(timer)
  }, [complete, onDone])

  useEffect(() => {
    const canvas = canvasRef.current
    const g = canvas?.getContext('2d')
    if (!canvas || !g) return
    const density = Math.min(2, window.devicePixelRatio || 1)
    const box = canvas.getBoundingClientRect()
    const zoom = box.height / WORLD_H
    canvas.width = Math.round(box.width * density)
    canvas.height = Math.round(box.height * density)
    const scale = zoom * density
    const viewW = box.width / zoom
    const wall = paintWall(scale)
    const lit = document.createElement('canvas')
    lit.width = canvas.width
    lit.height = canvas.height
    const l = lit.getContext('2d')
    if (!l) return

    const lights = SIGNS.map(() => 0)
    const awake = new Set<number>()
    const dust = Array.from({ length: 26 }, () => ({ x: Math.random() * WORLD_W, y: Math.random() * WORLD_H, s: 4 + Math.random() * 9, p: Math.random() * 6 }))
    const sparks: { x: number; y: number; vx: number; vy: number; life: number }[] = []
    let camera = 0
    let x = lamp.current.x * viewW
    let y = lamp.current.y * WORLD_H
    let frame = 0
    let last = performance.now()

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      // La lampe suit le doigt avec un léger retard ; près d'un bord, le mur défile.
      const ease = 1 - Math.exp(-dt * 14)
      x += (lamp.current.x * viewW - x) * ease
      y += (lamp.current.y * WORLD_H - y) * ease
      const edge = lamp.current.x > 0.72 ? (lamp.current.x - 0.72) / 0.28 : lamp.current.x < 0.28 ? (lamp.current.x - 0.28) / 0.28 : 0
      camera = Math.max(0, Math.min(WORLD_W - viewW, camera + edge * PAN_SPEED * dt))
      const flicker = 1 + Math.sin(now / 90) * 0.012 + Math.sin(now / 37) * 0.01
      const radius = LAMP * flicker
      const worldX = camera + x

      g.setTransform(1, 0, 0, 1, 0, 0)
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 1
      g.fillStyle = '#05060f'
      g.fillRect(0, 0, canvas.width, canvas.height)
      g.globalAlpha = 0.1
      g.drawImage(wall, -camera * scale, 0)
      g.globalAlpha = 1

      // Le mur n'apparaît que dans le halo.
      l.setTransform(1, 0, 0, 1, 0, 0)
      l.globalCompositeOperation = 'source-over'
      l.clearRect(0, 0, lit.width, lit.height)
      l.drawImage(wall, -camera * scale, 0)
      l.globalCompositeOperation = 'destination-in'
      l.scale(scale, scale)
      const halo = l.createRadialGradient(x, y, radius * 0.15, x, y, radius * 1.25)
      halo.addColorStop(0, 'rgba(0,0,0,1)')
      halo.addColorStop(0.55, 'rgba(0,0,0,0.85)')
      halo.addColorStop(1, 'rgba(0,0,0,0)')
      l.fillStyle = halo
      l.fillRect(0, 0, viewW, WORLD_H)
      g.drawImage(lit, 0, 0)

      g.setTransform(scale, 0, 0, scale, 0, 0)
      g.globalCompositeOperation = 'lighter'
      const warm = g.createRadialGradient(x, y, 0, x, y, radius * 1.5)
      warm.addColorStop(0, 'rgba(255, 190, 96, 0.3)')
      warm.addColorStop(1, 'rgba(255, 150, 60, 0)')
      g.fillStyle = warm
      g.fillRect(0, 0, viewW, WORLD_H)

      for (const mote of dust) {
        mote.x += Math.sin(now / 1400 + mote.p) * dt * 6
        mote.y -= mote.s * dt
        if (mote.y < 0) mote.y = WORLD_H
        const near = 1 - Math.hypot(mote.x - worldX, mote.y - y) / (radius * 1.1)
        if (near <= 0) continue
        g.fillStyle = `rgba(255, 226, 168, ${near * 0.6})`
        g.beginPath()
        g.arc(mote.x - camera, mote.y, 1.1, 0, Math.PI * 2)
        g.fill()
      }

      SIGNS.forEach((sign, index) => {
        if (!awake.has(index)) {
          const close = Math.hypot(sign.x - worldX, sign.y - y) < REACH
          lights[index] = Math.max(0, Math.min(1, lights[index] + (close ? dt / DWELL : -dt)))
          if (lights[index] >= 1) {
            awake.add(index)
            setFound([...awake])
            for (let i = 0; i < 26; i++) {
              const angle = Math.random() * Math.PI * 2
              const speed = 30 + Math.random() * 80
              sparks.push({ x: sign.x, y: sign.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 20, life: 1 })
            }
          }
        }
        if (lights[index] <= 0) return
        g.save()
        g.translate(sign.x - camera - 24, sign.y - 24)
        g.lineCap = 'round'
        g.lineJoin = 'round'
        g.lineWidth = 3.2
        g.shadowColor = '#ffb545'
        g.shadowBlur = (awake.has(index) ? 16 + Math.sin(now / 260 + index) * 5 : 8) * density
        g.strokeStyle = `rgba(255, 208, 122, ${lights[index]})`
        g.stroke(new Path2D(sign.d))
        g.restore()
      })

      for (let i = sparks.length - 1; i >= 0; i--) {
        const spark = sparks[i]
        spark.life -= dt * 1.3
        if (spark.life <= 0) {
          sparks.splice(i, 1)
          continue
        }
        spark.x += spark.vx * dt
        spark.y += spark.vy * dt
        spark.vy += 90 * dt
        g.fillStyle = `rgba(255, 205, 120, ${spark.life})`
        g.beginPath()
        g.arc(spark.x - camera, spark.y, 1.8 * spark.life + 0.4, 0, Math.PI * 2)
        g.fill()
      }

      g.globalCompositeOperation = 'source-over'
      EYES.forEach((eyes, index) => {
        const away = Math.min(1, Math.max(0, (Math.hypot(eyes.x - worldX, eyes.y - y) - radius * 1.15) / 40))
        const blink = (now / 1000 + index * 1.7) % 3.6 < 0.16 ? 0.1 : 1
        if (away <= 0) return
        g.fillStyle = `rgba(255, 214, 120, ${away * 0.85})`
        for (const side of [-1, 1]) {
          g.beginPath()
          g.ellipse(eyes.x - camera + (side * eyes.gap) / 2, eyes.y, 2.6, 2.6 * blink, 0, 0, Math.PI * 2)
          g.fill()
        }
      })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const aim = (event: PointerEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    lamp.current = {
      x: Math.max(0, Math.min(1, (event.clientX - box.left) / box.width)),
      // Un peu au-dessus du doigt, pour que la main ne cache pas ce qu'on éclaire.
      y: Math.max(0.05, Math.min(0.95, (event.clientY - box.top) / box.height - (event.pointerType === 'touch' ? 0.1 : 0))),
    }
  }

  const steer = (event: KeyboardEvent) => {
    const move = { ArrowLeft: [-0.06, 0], ArrowRight: [0.06, 0], ArrowUp: [0, -0.06], ArrowDown: [0, 0.06] }[event.key]
    if (!move) return
    event.preventDefault()
    lamp.current = {
      x: Math.max(0, Math.min(1, lamp.current.x + move[0])),
      y: Math.max(0.05, Math.min(0.95, lamp.current.y + move[1])),
    }
  }

  return (
    <div className="citadel">
      <canvas
        ref={canvasRef}
        className="citadel__tunnel"
        tabIndex={0}
        role="img"
        aria-label="Les souterrains de la citadelle, dans le noir. Déplacez la lampe pour trouver les signes."
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          aim(event)
        }}
        onPointerMove={aim}
        onKeyDown={steer}
      />
      <ul className="citadel__signs">
        {SIGNS.map((sign, index) => (
          <li key={sign.name} data-found={found.includes(index)} aria-label={`${sign.name}${found.includes(index) ? ', trouvé' : ''}`}>
            <svg viewBox="0 0 48 48" aria-hidden="true">
              <path d={sign.d} />
            </svg>
          </li>
        ))}
      </ul>
      <p className="citadel__hint" aria-live="polite">
        {complete
          ? 'Un courant d’air… il y a une porte au fond.'
          : found.length === 0
            ? 'Quatre signes sont gravés dans la pierre. Vers les bords, on avance.'
            : `Plus que ${SIGNS.length - found.length}.`}
      </p>
    </div>
  )
}

/* ---------- 2. La porte ronde ---------- */

/** Un sixième de tour à chaque fois. */
const TURN = 60
/** Toucher un anneau entraîne aussi le suivant : on commence donc par le centre. */
const RINGS = [
  { name: 'du centre', inner: 0, outer: 48, drags: [0, 1] },
  { name: 'du milieu', inner: 48, outer: 94, drags: [1, 2] },
  { name: 'du bord', inner: 94, outer: 140, drags: [2] },
]
/** Position de départ, en sixièmes de tour : trois gestes au centre, un au milieu, deux au bord. */
const START = [3, 2, 3]
const TURNS_BEFORE_HINT = 9

/** Le contour d'un anneau, avec un mince joint entre deux ; celui du centre est un disque plein. */
const annulus = (inner: number, outer: number) =>
  ring(150, 150, outer - 1.5) + (inner ? ring(150, 150, inner + 1.5) : '')

function RoundDoor({ onDone }: { onDone: () => void }) {
  const [turns, setTurns] = useState(START)
  const [count, setCount] = useState(0)
  const solved = turns.every((turn) => turn % 6 === 0)

  useEffect(() => {
    if (!solved) return
    const timer = window.setTimeout(onDone, DOOR_END)
    return () => window.clearTimeout(timer)
  }, [solved, onDone])

  const rotate = (index: number) => {
    if (solved) return
    setTurns(turns.map((turn, i) => (RINGS[index].drags.includes(i) ? turn + 1 : turn)))
    setCount(count + 1)
  }

  return (
    <div className="citadel">
      <svg className="citadel__door" data-solved={solved} viewBox="0 0 300 300">
        <defs>
          <radialGradient id="citadel-stone" cx="40%" cy="30%" r="80%">
            <stop offset="0" stopColor="#8f7c5c" />
            <stop offset="1" stopColor="#40331f" />
          </radialGradient>
          {RINGS.map((part, index) => (
            <clipPath key={part.name} id={`citadel-ring-${index}`}>
              <path d={annulus(part.inner, part.outer)} clipRule="evenodd" />
            </clipPath>
          ))}
        </defs>
        <circle cx="150" cy="150" r="148" fill="#1c150c" />
        {RINGS.map((part, index) => (
          <g
            key={part.name}
            className="citadel__ring"
            role="button"
            tabIndex={0}
            aria-label={`Tourner l’anneau ${part.name}`}
            style={{ transform: `rotate(${turns[index] * TURN}deg)` }}
            onClick={() => rotate(index)}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                rotate(index)
              }
            }}
          >
            <g clipPath={`url(#citadel-ring-${index})`}>
              <rect width="300" height="300" fill="url(#citadel-stone)" />
              <FortPlan />
            </g>
            <path className="citadel__edge" d={annulus(part.inner, part.outer)} />
          </g>
        ))}
      </svg>
      <p className="citadel__hint" aria-live="polite">
        {solved
          ? 'Clac.'
          : count >= TURNS_BEFORE_HINT
            ? 'Indice\u00a0: réglez le centre, puis le milieu, puis le bord.'
            : 'Le plan de la citadelle est en morceaux. Touchez les anneaux pour le remettre droit.'}
      </p>
    </div>
  )
}

/** Un plan de place forte : bastions en étoile, rues, place d'armes, et le fleuve d'un seul côté. */
function FortPlan() {
  return (
    <g className="citadel__plan">
      <path d="M58 92L52 52L92 58L122 74L128 26L172 26L178 74L208 58L248 52L242 92L226 122L268 134L262 176L224 178L228 204H72L76 178L38 176L32 134L74 122Z" />
      <path d="M98 100H202V186H98Z" />
      <path d="M150 28V122M98 143H40M202 143H260M112 186V204M188 186V204M98 100L62 62M202 100L238 62" />
      <path d="M150 122L156 140L175 140L160 151L166 169L150 158L134 169L140 151L125 140L144 140Z" />
      <path d="M50 224q10-9 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0M66 244q10-9 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t10 0M96 264q9-8 18 0t18 0t18 0t18 0t18 0t18 0" />
    </g>
  )
}

/* ---------- La citadelle vue du fleuve ---------- */

function Skyline({ night = false }: { night?: boolean }) {
  const sky = night ? ['#070a1f', '#1a2354', '#38407a'] : ['#33407f', '#d9796a', '#ffd38a']
  const wall = night ? '#0b0d1c' : '#3a2436'
  return (
    <svg className="citadel__skyline" viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="citadel-sky" x1="0" y1="0" x2="0" y2="1">
          {sky.map((color, index) => (
            <stop key={color} offset={index / 2} stopColor={color} />
          ))}
        </linearGradient>
        <radialGradient id="citadel-glow">
          <stop offset="0" stopColor={night ? '#e9ecff' : '#fff2c4'} stopOpacity="0.9" />
          <stop offset="1" stopColor={night ? '#aab4ff' : '#ffc46b'} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="360" height="200" fill="url(#citadel-sky)" />
      {night &&
        [[30, 24], [74, 50], [112, 18], [150, 42], [196, 22], [236, 54], [318, 20], [342, 60], [18, 74], [212, 78]].map(([x, y], index) => (
          <circle key={x} className="citadel__star" cx={x} cy={y} r="1.3" fill="#fff" style={{ animationDelay: `${index * 0.35}s` }} />
        ))}
      <g className={night ? undefined : 'citadel__sun'}>
        <circle cx="272" cy={night ? 44 : 112} r={night ? 34 : 74} fill="url(#citadel-glow)" />
        <circle cx="272" cy={night ? 44 : 112} r={night ? 12 : 22} fill={night ? '#f1f0e2' : '#fff0bd'} />
      </g>
      <g fill={wall}>
        <path d="M0 150L22 112H64L78 118H96V84h5v-7h6v7h7v-7h6v7h7v-7h6v7h5V116H176V96h4v-6h5v6h6v-6h5v6h6v-6h5v6h4V114H238L252 124H296L318 104H360V160H0Z" />
        <path d="M0 150L22 112L36 150ZM296 124L318 104L334 152Z" opacity="0.6" />
      </g>
      {night && (
        <g className="citadel__lantern">
          <circle cx="146" cy="138" r="16" fill="#ffb545" opacity="0.25" />
          <path d="M141 150V138a5 5 0 0 1 10 0V150Z" fill="#ffc766" />
        </g>
      )}
      <rect y="150" width="360" height="50" fill={night ? '#0a1030' : '#6b4a72'} />
      <g stroke={night ? '#7f8cd0' : '#ffd9a0'} strokeLinecap="round" strokeWidth="1.6" opacity="0.6">
        <path d="M236 160H308M248 169H296M226 178H318M256 187H288M30 166H62M92 180H140M20 190H70" />
      </g>
    </svg>
  )
}
