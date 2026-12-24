import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react'

/*
 * Retour du marché : les légumes volent au-dessus de la planche et se tranchent d'un geste, à un ou
 * deux doigts. Les affaires des enfants volent aussi : celles-là, on n'y touche pas. Tout est dessiné ici.
 */

type Step = 'intro' | 'kitchen' | 'table'
type Draw = (g: CanvasRenderingContext2D) => void
type Food = { id: string; label: string; juice: string; flesh: string; draw: Draw }
type Toy = { id: string; warning: string; draw: Draw }

const TAU = Math.PI * 2

const blob = (g: CanvasRenderingContext2D, colors: [string, string, string], path: () => void) => {
  const paint = g.createRadialGradient(-10, -13, 3, 0, 0, 40)
  paint.addColorStop(0, colors[0])
  paint.addColorStop(0.45, colors[1])
  paint.addColorStop(1, colors[2])
  g.fillStyle = paint
  g.beginPath()
  path()
  g.fill()
}

const shine = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, angle = -0.6) => {
  g.fillStyle = 'rgba(255, 255, 255, 0.5)'
  g.beginPath()
  g.ellipse(x, y, rx, ry, angle, 0, TAU)
  g.fill()
}

const leaf = (g: CanvasRenderingContext2D, angle: number, length: number, width: number, color: string) => {
  g.save()
  g.rotate(angle)
  g.fillStyle = color
  g.beginPath()
  g.moveTo(0, 0)
  g.quadraticCurveTo(width, -length * 0.55, 0, -length)
  g.quadraticCurveTo(-width, -length * 0.55, 0, 0)
  g.fill()
  g.restore()
}

/** Ce que le chef veut, dessiné autour de (0, 0) dans un rayon de 40 environ. */
const FOODS: Food[] = [
  {
    id: 'tomate',
    label: 'Tomates',
    juice: '#ff5a3c',
    flesh: '#ff9a7a',
    draw: (g) => {
      blob(g, ['#ff8a64', '#e2382a', '#8f1518'], () => g.ellipse(0, 3, 32, 28, 0, 0, TAU))
      shine(g, -13, -8, 8, 4)
      g.save()
      g.translate(0, -22)
      for (let i = 0; i < 5; i++) leaf(g, (i / 5) * TAU + 0.3, 17, 5, '#3f7d3a')
      g.restore()
    },
  },
  {
    id: 'carotte',
    label: 'Carottes',
    juice: '#ff9a2e',
    flesh: '#ffc06a',
    draw: (g) => {
      g.save()
      g.translate(0, -20)
      for (const angle of [-0.5, -0.2, 0.12, 0.45]) leaf(g, angle, 24, 5, '#4c9142')
      g.restore()
      blob(g, ['#ffc070', '#f0801f', '#b34d0c'], () => {
        g.moveTo(-14, -18)
        g.quadraticCurveTo(0, -28, 14, -18)
        g.quadraticCurveTo(13, 12, 0, 42)
        g.quadraticCurveTo(-13, 12, -14, -18)
      })
      g.strokeStyle = 'rgba(140, 60, 10, 0.45)'
      g.lineWidth = 1.8
      g.lineCap = 'round'
      g.beginPath()
      g.moveTo(-11, -8)
      g.lineTo(-3, -7)
      g.moveTo(9, 4)
      g.lineTo(2, 5)
      g.moveTo(-7, 14)
      g.lineTo(-1, 15)
      g.stroke()
      shine(g, -6, -8, 2.6, 9, 0.1)
    },
  },
  {
    id: 'asperge',
    label: 'Asperges',
    juice: '#a8cf5e',
    flesh: '#e6f2bd',
    draw: (g) => {
      const stem = g.createLinearGradient(0, -40, 0, 42)
      stem.addColorStop(0, '#6d9a45')
      stem.addColorStop(0.45, '#a9c873')
      stem.addColorStop(1, '#f1ecd2')
      for (const [x, lift] of [[-12, 5], [12, 7], [0, 0]]) {
        g.fillStyle = stem
        g.beginPath()
        g.roundRect(x - 6, -22 + lift, 12, 62 - lift, 5)
        g.fill()
        g.fillStyle = '#5f8a3e'
        g.beginPath()
        g.moveTo(x - 7, -18 + lift)
        g.quadraticCurveTo(x - 7, -36 + lift, x, -42 + lift)
        g.quadraticCurveTo(x + 7, -36 + lift, x + 7, -18 + lift)
        g.closePath()
        g.fill()
        g.save()
        g.translate(x, -20 + lift)
        leaf(g, -0.45, 13, 4, '#7f6aa0')
        leaf(g, 0.45, 13, 4, '#8b78ac')
        g.restore()
      }
      g.fillStyle = '#c9803a'
      g.fillRect(-20, 13, 40, 6)
    },
  },
  {
    id: 'citron',
    label: 'Citrons',
    juice: '#ffe14d',
    flesh: '#fff6b8',
    draw: (g) => {
      blob(g, ['#fff3a0', '#f7cf2c', '#c18d0c'], () => {
        g.moveTo(-38, 0)
        g.quadraticCurveTo(-30, -7, -25, -14)
        g.bezierCurveTo(-12, -30, 14, -30, 26, -13)
        g.quadraticCurveTo(31, -6, 38, 0)
        g.quadraticCurveTo(31, 6, 26, 13)
        g.bezierCurveTo(14, 30, -12, 30, -25, 14)
        g.quadraticCurveTo(-30, 7, -38, 0)
      })
      shine(g, -9, -13, 10, 4, -0.3)
    },
  },
  {
    id: 'cepe',
    label: 'Cèpes',
    juice: '#d8b07a',
    flesh: '#fff1d6',
    draw: (g) => {
      blob(g, ['#fff8e6', '#ecd6ae', '#b8935e'], () => {
        g.moveTo(-10, -4)
        g.quadraticCurveTo(-22, 32, -8, 36)
        g.lineTo(9, 36)
        g.quadraticCurveTo(22, 32, 10, -4)
      })
      blob(g, ['#c98a50', '#8f5327', '#4f2a10'], () => {
        g.moveTo(-34, 0)
        g.bezierCurveTo(-34, -40, 34, -40, 34, 0)
        g.quadraticCurveTo(0, 12, -34, 0)
      })
      shine(g, -13, -17, 9, 4)
    },
  },
]

/** ✏️ Les affaires des petites, à ne surtout pas couper. */
const TOYS: Toy[] = [
  {
    id: 'doudou',
    warning: 'Pas le doudou\u00a0!',
    draw: (g) => {
      g.fillStyle = '#b98cc9'
      for (const x of [-19, 19]) {
        g.beginPath()
        g.arc(x, -22, 11, 0, TAU)
        g.fill()
      }
      blob(g, ['#e6c6ee', '#c79ad6', '#8d5fa0'], () => g.arc(0, 2, 30, 0, TAU))
      g.fillStyle = '#f7e9fa'
      g.beginPath()
      g.ellipse(0, 11, 13, 10, 0, 0, TAU)
      g.fill()
      g.fillStyle = '#2b1a22'
      for (const [x, y, r] of [[-11, -5, 3], [11, -5, 3], [0, 7, 3.4]]) {
        g.beginPath()
        g.arc(x, y, r, 0, TAU)
        g.fill()
      }
    },
  },
  {
    id: 'chaussette',
    warning: 'Pas la chaussette\u00a0!',
    draw: (g) => {
      g.save()
      g.beginPath()
      g.moveTo(-14, -36)
      g.lineTo(12, -36)
      g.lineTo(12, 6)
      g.quadraticCurveTo(34, 10, 32, 25)
      g.quadraticCurveTo(28, 36, 4, 33)
      g.quadraticCurveTo(-14, 31, -14, 10)
      g.closePath()
      g.clip()
      g.fillStyle = '#f6f0ff'
      g.fillRect(-40, -40, 80, 80)
      g.fillStyle = '#4f8fd6'
      for (let y = -36; y < 36; y += 16) g.fillRect(-40, y, 80, 8)
      g.fillStyle = '#ff7aa0'
      g.beginPath()
      g.arc(28, 28, 15, 0, TAU)
      g.fill()
      g.restore()
    },
  },
  {
    id: 'cube',
    warning: 'Pas le cube\u00a0!',
    draw: (g) => {
      g.fillStyle = '#d99a4e'
      g.beginPath()
      g.roundRect(-27, -27, 54, 54, 8)
      g.fill()
      g.fillStyle = '#fbe6bf'
      g.beginPath()
      g.roundRect(-20, -20, 40, 40, 5)
      g.fill()
      g.fillStyle = '#d2493a'
      g.font = '700 32px Georgia, serif'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText('A', 0, 2)
    },
  },
]

/** Ce qu'il faut couper de chaque légume. */
const NEEDED = 3
const TABLE_END = 3200

export function MarketGame({ onWin }: { onWin: () => void }) {
  const [step, setStep] = useState<Step>('intro')
  const toTable = useCallback(() => setStep('table'), [])

  if (step === 'intro') {
    return (
      <div className="market">
        <Stall />
        <p className="market__line">Le chef rentre du marché. Il lui faut deux commis, et vite.</p>
        <button type="button" className="button market__button" onClick={() => setStep('kitchen')}>
          Enfiler le tablier
        </button>
      </div>
    )
  }
  if (step === 'kitchen') return <Kitchen onDone={toTable} />
  return <Table onWin={onWin} />
}

/* ---------- 1. La cuisine ---------- */

const HEIGHT = 420
const GRAVITY = 400
const RADIUS = 34
const SPRITE = 120

type Flying = { food?: Food; toy?: Toy; x: number; y: number; vx: number; vy: number; angle: number; spin: number }
type Half = { food: Food; side: 1 | -1; cut: number; x: number; y: number; vx: number; vy: number; angle: number; spin: number; age: number }
type Drip = { x: number; y: number; vx: number; vy: number; r: number; color: string; life: number }
type Stain = { x: number; y: number; r: number; color: string; life: number; seed: number }
type Word = { text: string; x: number; y: number; life: number; bad: boolean }
type Blade = { points: { x: number; y: number; at: number }[]; streak: number }

const between = (min: number, max: number) => min + Math.random() * (max - min)
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)]

/** La planche : des lames de bois sombre sous une lampe chaude. */
function paintBoard(width: number, scale: number) {
  const canvas = document.createElement('canvas')
  canvas.width = Math.ceil(width * scale)
  canvas.height = Math.ceil(HEIGHT * scale)
  const g = canvas.getContext('2d')
  if (!g) return canvas
  g.scale(scale, scale)
  const plank = 70
  for (let i = 0; i * plank < HEIGHT; i++) {
    g.fillStyle = ['#4a2c1c', '#53321f', '#452818'][i % 3]
    g.fillRect(0, i * plank, width, plank)
    for (let line = 0; line < 9; line++) {
      const y = i * plank + 5 + line * 7.4
      g.strokeStyle = `rgba(24, 11, 5, ${0.12 + ((line * 7 + i * 3) % 5) * 0.045})`
      g.lineWidth = 1.1
      g.beginPath()
      g.moveTo(0, y)
      for (let x = 0; x <= width; x += 24) g.lineTo(x, y + Math.sin(x / 46 + i * 2.1 + line * 0.5) * 2.4)
      g.stroke()
    }
    g.fillStyle = 'rgba(12, 5, 2, 0.55)'
    g.fillRect(0, i * plank, width, 2)
  }
  const lamp = g.createRadialGradient(width / 2, HEIGHT * 0.35, 20, width / 2, HEIGHT * 0.45, HEIGHT * 0.72)
  lamp.addColorStop(0, 'rgba(255, 190, 110, 0.32)')
  lamp.addColorStop(0.5, 'rgba(120, 50, 20, 0.05)')
  lamp.addColorStop(1, 'rgba(10, 4, 4, 0.72)')
  g.fillStyle = lamp
  g.fillRect(0, 0, width, HEIGHT)
  return canvas
}

function sprite(draw: Draw, scale: number) {
  const canvas = document.createElement('canvas')
  canvas.width = SPRITE * scale
  canvas.height = SPRITE * scale
  const g = canvas.getContext('2d')
  if (g) {
    g.scale(scale, scale)
    g.translate(SPRITE / 2, SPRITE / 2)
    draw(g)
  }
  return canvas
}

/** Distance d'un point au segment tracé par le couteau. */
function distance(px: number, py: number, ax: number, ay: number, bx: number, by: number) {
  const dx = bx - ax
  const dy = by - ay
  const along = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(px - ax - dx * along, py - ay - dy * along)
}

function Kitchen({ onDone }: { onDone: () => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const slice = useRef<(id: number, x: number, y: number, start: boolean) => void>(() => {})
  const blades = useRef(new Map<number, Blade>())
  const [cut, setCut] = useState<Record<string, number>>({})
  const [notice, setNotice] = useState('Tranchez d’un geste. À deux doigts, c’est plus rapide.')
  const complete = FOODS.every((food) => (cut[food.id] ?? 0) >= NEEDED)

  useEffect(() => {
    if (!complete) return
    setNotice('Envoyez\u00a0!')
    const timer = window.setTimeout(onDone, 1500)
    return () => window.clearTimeout(timer)
  }, [complete, onDone])

  useEffect(() => {
    const canvas = canvasRef.current
    const g = canvas?.getContext('2d')
    if (!canvas || !g) return
    // Sur un petit écran, la planche et la commande doivent se voir ensemble.
    canvas.parentElement?.scrollIntoView({ block: 'nearest' })
    const density = Math.min(2, window.devicePixelRatio || 1)
    const box = canvas.getBoundingClientRect()
    canvas.width = Math.round(box.width * density)
    canvas.height = Math.round(box.height * density)
    const scale = (box.height / HEIGHT) * density
    const width = canvas.width / scale
    const board = paintBoard(width, scale)
    const sprites = new Map([...FOODS, ...TOYS].map((thing) => [thing.id, sprite(thing.draw, scale)]))

    const tally: Record<string, number> = {}
    let flying: Flying[] = []
    let halves: Half[] = []
    let drips: Drip[] = []
    let stains: Stain[] = []
    let words: Word[] = []
    let shake = 0
    let nextThrow = performance.now() + 500
    let throws = 0
    let frame = 0
    let last = performance.now()
    const left = () => FOODS.filter((food) => (tally[food.id] ?? 0) < NEEDED)

    const launch = (thing: { food?: Food; toy?: Toy }) => {
      const x = between(width * 0.16, width * 0.84)
      flying.push({
        ...thing,
        x,
        y: HEIGHT + 44,
        vx: (width / 2 - x) * between(0.1, 0.45),
        vy: -between(480, 555),
        angle: between(-0.6, 0.6),
        spin: between(-2, 2),
      })
    }

    slice.current = (id, x, y, start) => {
      const point = { x: (x / box.width) * width, y: (y / box.height) * HEIGHT, at: performance.now() }
      const blade = blades.current.get(id)
      if (start || !blade) {
        blades.current.set(id, { points: [point], streak: 0 })
        return
      }
      const from = blade.points[blade.points.length - 1]
      blade.points.push(point)
      if (Math.hypot(point.x - from.x, point.y - from.y) < 2) return
      const direction = Math.atan2(point.y - from.y, point.x - from.x)
      flying = flying.filter((item) => {
        if (distance(item.x, item.y, from.x, from.y, point.x, point.y) > RADIUS) return true
        if (item.toy) {
          // On n'y perd rien, mais ça secoue : le jouet repart d'où il vient.
          shake = 1
          words = [{ text: item.toy.warning, x: item.x, y: item.y, life: 1, bad: true }]
          setNotice('Ça, c’est aux petites.')
          return false
        }
        const food = item.food
        if (!food) return true
        blade.streak += 1
        for (const side of [1, -1] as const) {
          halves.push({
            food,
            side,
            cut: direction - item.angle,
            x: item.x,
            y: item.y,
            vx: item.vx - Math.sin(direction) * side * 70,
            vy: Math.min(item.vy, 0) * 0.4 + Math.cos(direction) * side * 70 - 60,
            angle: item.angle,
            spin: item.spin + side * 1.8,
            age: 0,
          })
        }
        for (let i = 0; i < 16; i++) {
          const angle = direction + between(-0.9, 0.9) + (i % 2 ? Math.PI : 0)
          const speed = between(50, 260)
          drips.push({ x: item.x, y: item.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 40, r: between(1.5, 5), color: food.juice, life: 1 })
        }
        stains.push({ x: item.x, y: item.y, r: between(20, 30), color: food.juice, life: 1, seed: Math.random() * 9 })
        // Un seul mot à la fois sur la planche, et l'avertissement passe avant le compliment.
        if (blade.streak >= 2 && !words.some((word) => word.bad)) {
          words = [{ text: blade.streak === 2 ? 'Et de deux\u00a0!' : 'Quel geste\u00a0!', x: item.x, y: item.y - 34, life: 1, bad: false }]
        }
        tally[food.id] = Math.min(NEEDED, (tally[food.id] ?? 0) + 1)
        setCut({ ...tally })
        return false
      })
    }

    const drawHalf = (half: Half) => {
      const image = sprites.get(half.food.id)
      if (!image) return
      g.save()
      g.translate(half.x, half.y)
      g.rotate(half.angle)
      g.rotate(half.cut)
      g.beginPath()
      g.rect(-SPRITE / 2, half.side > 0 ? 0 : -SPRITE / 2, SPRITE, SPRITE / 2)
      g.clip()
      g.save()
      g.rotate(-half.cut)
      g.drawImage(image, -SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE)
      g.globalCompositeOperation = 'source-atop'
      g.restore()
      // La chair, le long de la coupe.
      g.fillStyle = half.food.flesh
      g.beginPath()
      g.ellipse(0, 0, 25, 4.5, 0, 0, TAU)
      g.fill()
      g.restore()
    }

    const tick = (now: number) => {
      const dt = Math.min(0.04, (now - last) / 1000)
      last = now
      const missing = left()
      if (missing.length && now >= nextThrow) {
        throws += 1
        launch({ food: pick(missing) })
        if (throws > 3 && Math.random() < 0.5) launch({ food: pick(missing) })
        if (throws > 2 && Math.random() < 0.34) launch({ toy: pick(TOYS) })
        nextThrow = now + between(950, 1350)
      }

      g.setTransform(1, 0, 0, 1, 0, 0)
      shake = Math.max(0, shake - dt * 2.6)
      const jolt = Math.sin(now / 16) * shake * 7 * density
      g.fillStyle = '#1a0d08'
      g.fillRect(0, 0, canvas.width, canvas.height)
      g.drawImage(board, jolt, 0)
      g.setTransform(scale, 0, 0, scale, jolt, 0)

      stains = stains.filter((stain) => (stain.life -= dt * 0.35) > 0)
      for (const stain of stains) {
        g.globalAlpha = Math.min(0.42, stain.life * 0.6)
        g.fillStyle = stain.color
        for (let i = 0; i < 7; i++) {
          const angle = stain.seed + i * 0.9
          const away = i === 0 ? 0 : stain.r * (0.6 + ((i * 37) % 10) / 14)
          g.beginPath()
          g.arc(stain.x + Math.cos(angle) * away, stain.y + Math.sin(angle) * away, i === 0 ? stain.r * 0.7 : stain.r * (0.14 + ((i * 13) % 7) / 28), 0, TAU)
          g.fill()
        }
      }
      g.globalAlpha = 1

      for (const item of flying) {
        item.vy += GRAVITY * dt
        item.x += item.vx * dt
        item.y += item.vy * dt
        item.angle += item.spin * dt
        const image = sprites.get(item.food?.id ?? item.toy?.id ?? '')
        if (!image) continue
        g.save()
        g.translate(item.x, item.y)
        g.fillStyle = 'rgba(10, 4, 2, 0.28)'
        g.beginPath()
        g.ellipse(9, 15, 30, 26, 0, 0, TAU)
        g.fill()
        g.rotate(item.angle)
        g.drawImage(image, -SPRITE / 2, -SPRITE / 2, SPRITE, SPRITE)
        g.restore()
      }
      flying = flying.filter((item) => item.y < HEIGHT + 70)

      for (const half of halves) {
        half.age += dt
        half.vy += GRAVITY * 1.5 * dt
        half.x += half.vx * dt
        half.y += half.vy * dt
        half.angle += half.spin * dt
        drawHalf(half)
      }
      halves = halves.filter((half) => half.y < HEIGHT + 70)

      drips = drips.filter((drip) => (drip.life -= dt * 1.5) > 0)
      for (const drip of drips) {
        drip.vy += GRAVITY * dt
        drip.x += drip.vx * dt
        drip.y += drip.vy * dt
        g.fillStyle = drip.color
        g.beginPath()
        g.arc(drip.x, drip.y, drip.r * drip.life, 0, TAU)
        g.fill()
      }

      // Le fil du couteau : un trait effilé qui s'efface vite.
      for (const blade of blades.current.values()) {
        blade.points = blade.points.filter((point, index) => now - point.at < 130 || index === blade.points.length - 1)
        for (let i = 1; i < blade.points.length; i++) {
          const a = blade.points[i - 1]
          const b = blade.points[i]
          const fresh = i / blade.points.length
          g.lineCap = 'round'
          g.strokeStyle = `rgba(255, 214, 150, ${fresh * 0.35})`
          g.lineWidth = 13 * fresh
          g.beginPath()
          g.moveTo(a.x, a.y)
          g.lineTo(b.x, b.y)
          g.stroke()
          g.strokeStyle = `rgba(255, 255, 255, ${fresh})`
          g.lineWidth = 4 * fresh
          g.stroke()
        }
      }

      words = words.filter((word) => (word.life -= dt * 1.1) > 0)
      g.textAlign = 'center'
      g.font = '650 25px "Fraunces Variable", Georgia, serif'
      for (const word of words) {
        const half = g.measureText(word.text).width / 2 + 8
        const x = Math.max(half, Math.min(width - half, word.x))
        const y = Math.max(34, word.y - (1 - word.life) * 34)
        g.globalAlpha = Math.min(1, word.life * 2)
        g.lineWidth = 5
        g.lineJoin = 'round'
        g.strokeStyle = 'rgba(26, 10, 6, 0.8)'
        g.strokeText(word.text, x, y)
        g.fillStyle = word.bad ? '#ff9d8d' : '#ffe0a0'
        g.fillText(word.text, x, y)
      }
      g.globalAlpha = 1
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [])

  const move = (event: PointerEvent<HTMLCanvasElement>, start: boolean) => {
    if (!start && !blades.current.has(event.pointerId)) return
    const box = event.currentTarget.getBoundingClientRect()
    slice.current(event.pointerId, event.clientX - box.left, event.clientY - box.top, start)
  }
  const lift = (event: PointerEvent<HTMLCanvasElement>) => {
    blades.current.delete(event.pointerId)
  }

  return (
    <div className="market">
      <canvas
        ref={canvasRef}
        className="market__board"
        role="img"
        aria-label="La planche du chef. Tranchez les légumes d’un geste, épargnez les jouets."
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId)
          move(event, true)
        }}
        onPointerMove={(event) => move(event, false)}
        onPointerUp={lift}
        onPointerCancel={lift}
      />
      <ul className="market__order">
        {FOODS.map((food) => {
          const count = cut[food.id] ?? 0
          return (
            <li key={food.id} data-done={count >= NEEDED} aria-label={`${food.label}, ${count} sur ${NEEDED}`}>
              <Thumb draw={food.draw} />
              <span className="market__ticks" aria-hidden="true">
                {Array.from({ length: NEEDED }, (_, index) => (
                  <span key={index} data-lit={index < count} />
                ))}
              </span>
            </li>
          )
        })}
      </ul>
      <p className="market__notice" aria-live="polite">
        {notice}
      </p>
    </div>
  )
}

/** Le même dessin que sur la planche, en petit, pour la commande. */
function Thumb({ draw }: { draw: Draw }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = ref.current?.getContext('2d')
    if (!g) return
    g.setTransform(1, 0, 0, 1, 0, 0)
    g.clearRect(0, 0, 100, 100)
    g.setTransform(1.05, 0, 0, 1.05, 50, 50)
    draw(g)
  }, [draw])
  return <canvas ref={ref} width="100" height="100" aria-hidden="true" />
}

/* ---------- 2. La table ---------- */

function Table({ onWin }: { onWin: () => void }) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(onWin, TABLE_END)
    return () => window.clearTimeout(timer)
  }, [open, onWin])

  return (
    <div className="market" data-open={open}>
      <button type="button" className="market__table" aria-label="Soulever la cloche" disabled={open} onClick={() => setOpen(true)}>
        <svg viewBox="0 0 360 340" aria-hidden="true">
          <defs>
            <linearGradient id="market-noon" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#6fb0e4" />
              <stop offset="0.6" stopColor="#c3e1f3" />
              <stop offset="1" stopColor="#fdf3d6" />
            </linearGradient>
            <linearGradient id="market-silver" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#7d8492" />
              <stop offset="0.3" stopColor="#f7f9fc" />
              <stop offset="0.55" stopColor="#b9c0cc" />
              <stop offset="1" stopColor="#666d7b" />
            </linearGradient>
            <radialGradient id="market-warm">
              <stop offset="0" stopColor="#ffdf9a" stopOpacity="0.95" />
              <stop offset="1" stopColor="#ffb14d" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="360" height="340" fill="#3a1d1c" />
          <g>
            <rect x="52" y="20" width="256" height="150" rx="6" fill="url(#market-noon)" />
            <circle cx="258" cy="54" r="17" fill="#fff3bf" />
            <path d="M52 128H308V170H52Z" fill="#9db7b4" />
            <path d="M52 128q40-9 86-2t74-1 96 3v4H52Z" fill="#5f8257" />
            <path d="M186 138h62M196 146h40M178 155h78" stroke="#fff" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
            <path d="M180 20V170M52 82H308" stroke="#241010" strokeWidth="5" />
            <rect x="52" y="20" width="256" height="150" rx="6" fill="none" stroke="#241010" strokeWidth="8" />
          </g>
          <path d="M0 236Q180 206 360 236V340H0Z" fill="#f7efe0" />
          <path d="M0 236Q180 206 360 236V246Q180 216 0 246Z" fill="#fff" opacity="0.7" />
          {[58, 302].map((x) => (
            <g key={x}>
              <ellipse cx={x} cy="250" rx="17" ry="5" fill="#d8cbb4" />
              <path d={`M${x - 17} 176h34q3 38-17 40q-20-2-17-40Z`} fill="#fff" opacity="0.4" />
              <path d={`M${x - 17} 192h34q-1 23-17 24q-16-1-17-24Z`} fill="#8e2338" />
              <path d={`M${x} 216v32M${x - 13} 249h26`} stroke="#fff" strokeWidth="3" strokeLinecap="round" />
            </g>
          ))}
          <ellipse cx="180" cy="286" rx="112" ry="24" fill="#d8cbb4" />
          <ellipse cx="180" cy="280" rx="110" ry="23" fill="#fff" />
          <ellipse cx="180" cy="279" rx="80" ry="15" fill="#f1e8d8" />
          <g className="market__glow">
            <circle cx="180" cy="236" r="100" fill="url(#market-warm)" />
          </g>
          <g className="market__card">
            <path d="M126 222L180 208L234 222V280L180 268L126 280Z" fill="#fffaf0" />
            <path d="M180 208V268" stroke="#d9c8a8" strokeWidth="1.5" />
            <path d="M136 234l34-8M136 246l34-8M136 258l24-6M190 226l34 8M190 238l34 8M190 250l24 6" stroke="#96303a" strokeWidth="2.4" strokeLinecap="round" />
          </g>
          <g className="market__cloche">
            <path d="M88 274a92 88 0 0 1 184 0Z" fill="url(#market-silver)" />
            <rect x="80" y="271" width="200" height="9" rx="4.5" fill="#9aa1af" />
            <circle cx="180" cy="180" r="9" fill="url(#market-silver)" />
            <path d="M112 252q8-38 40-52" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity="0.75" />
          </g>
        </svg>
      </button>
      {open ? (
        <p className="market__verdict">La table est pour vous deux.</p>
      ) : (
        <p className="market__line">Le plat est prêt. Soulevez la cloche.</p>
      )}
    </div>
  )
}

/* ---------- L'étal ---------- */

function Stall() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const g = canvas?.getContext('2d')
    if (!canvas || !g) return
    g.setTransform(2, 0, 0, 2, 0, 0)
    const sky = g.createLinearGradient(0, 0, 0, 220)
    sky.addColorStop(0, '#f3b26b')
    sky.addColorStop(1, '#ffe7b8')
    g.fillStyle = sky
    g.fillRect(0, 0, 360, 220)
    g.fillStyle = '#d9925a'
    for (const [x, w, h] of [[0, 74, 96], [80, 56, 122], [142, 80, 88], [228, 58, 116], [292, 70, 92]]) {
      g.fillRect(x, 170 - h, w, h)
      g.beginPath()
      g.moveTo(x - 5, 170 - h)
      g.lineTo(x + w / 2, 146 - h)
      g.lineTo(x + w + 5, 170 - h)
      g.fill()
    }
    g.fillStyle = '#7a4526'
    g.fillRect(26, 60, 8, 130)
    g.fillRect(326, 60, 8, 130)
    // Le store rayé.
    for (let i = 0; i < 11; i++) {
      g.fillStyle = i % 2 ? '#fff4de' : '#b5313a'
      const x = 15 + i * 30
      g.beginPath()
      g.moveTo(x + 6 - i * 1.1, 26)
      g.lineTo(x + 35 - i * 1.1, 26)
      g.lineTo(x + 30, 72)
      g.arc(x + 15, 72, 15, 0, Math.PI)
      g.closePath()
      g.fill()
    }
    g.fillStyle = '#8f5530'
    g.fillRect(12, 152, 336, 68)
    g.fillStyle = '#a96a3e'
    g.fillRect(12, 152, 336, 8)
    FOODS.forEach((food, index) => {
      const x = 48 + index * 66
      for (const [dx, dy, angle] of [[-14, 0, -0.5], [14, 1, 0.5], [0, -16, 0.1], [-2, 6, -0.2]]) {
        g.save()
        g.translate(x + dx, 136 + dy)
        g.rotate(angle)
        g.scale(0.56, 0.56)
        food.draw(g)
        g.restore()
      }
      g.fillStyle = '#6b3a1e'
      g.fillRect(x - 31, 150, 62, 30)
      g.fillStyle = '#c98a54'
      g.fillRect(x - 29, 152, 58, 7)
      g.fillRect(x - 29, 162, 58, 7)
      g.fillRect(x - 29, 172, 58, 6)
    })
  }, [])

  return <canvas ref={ref} className="market__stall" width="720" height="440" aria-hidden="true" />
}
