import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { Bear, Cat } from './Bibs'
import type { GameProps } from './types'

/** Rayon de la lumière, en fraction de la largeur de la salle. Il grandit un peu à chaque habitant trouvé. */
const BEAM = 0.2
const BEAM_GROWTH = 0.012
/** Au doigt, la lumière se pose un peu au-dessus du point touché (fraction de la hauteur) : sinon le doigt cacherait ce qu'elle éclaire. */
const FINGER_OFFSET = 0.13
/** Temps pendant lequel la lumière doit rester sur un habitant pour qu'il s'allume, en millisecondes. */
const DWELL = 450
/** Sans trouvaille pendant ce temps, un reflet scintille là où il reste quelqu'un à trouver. */
const GLINT_DELAY = 9000
/** Déplacement de la lumière à chaque flèche du clavier, en fraction de la salle. */
const KEY_STEP = 0.06
/** Temps laissé à la salle pour s'allumer avant d'annoncer la victoire. */
const REVEAL = 1900
/** Là où la lumière attend au départ : sur le fond, entre la pieuvre et la tortue. */
const START = { x: 0.4, y: 0.66 }

type Creature = {
  id: string
  /** Ce qui s'affiche quand elle le trouve. */
  cry: string
  /** Le centre du dessin, en fractions de la largeur et de la hauteur de la salle. */
  x: number
  y: number
  /** Largeur du dessin, puis distance à laquelle la lumière le « tient », en fractions de la largeur de la salle. */
  size: number
  reach: number
  art: ReactNode
}

const INK = '#16243f'

const whale = (
  <svg viewBox="0 0 120 70">
    <path
      d="M37 13c-1-5-5-7-9-6M40 13c1-5 5-7 9-6M38.5 14V6"
      fill="none"
      stroke="#cfeaff"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <path d="M90 37c8-2 13-9 15-18c4 5 6 9 5 14c5-1 8 0 9 3c-6 6-15 9-27 8z" fill="#5b93bf" />
    <path d="M6 40C6 24 26 14 50 14c24 0 40 10 46 22c-4 14-24 24-50 24C24 60 6 54 6 40z" fill="#6ea8d4" />
    <path d="M8 44c8 10 24 15 40 15c18 0 34-6 44-16c-12 6-28 9-44 9c-16 0-30-3-40-8z" fill="#d7ecfa" />
    <circle cx="24" cy="36" r="2.6" fill={INK} />
    <path d="M10 44c5 2 10 2 15 0" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
    <path d="M46 46c2 8 8 12 16 12c-3-5-4-9-4-13z" fill="#5b93bf" />
  </svg>
)

const turtle = (
  <svg viewBox="0 0 80 60">
    <g fill="#9bd8a4">
      <ellipse cx="63" cy="28" rx="9" ry="7" />
      <path d="M46 16c5-9 13-11 18-8c-3 7-9 11-17 12z" />
      <path d="M46 44c5 9 13 11 18 8c-3-7-9-11-17-12z" />
      <path d="M17 20c-6-4-11-3-13 0c4 4 8 6 14 5z" />
      <path d="M17 40c-6 4-11 3-13 0c4-4 8-6 14-5z" />
    </g>
    <ellipse cx="34" cy="30" rx="22" ry="16" fill="#3f9f7c" />
    <path
      d="M34 15v30M21 21l9 9l-9 9M47 21l-9 9l9 9"
      fill="none"
      stroke="#2c7a5e"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="66.5" cy="26" r="1.7" fill={INK} />
  </svg>
)

const jellyfish = (
  <svg viewBox="0 0 60 84">
    <path
      d="M16 36c-3 10 3 16 0 26M25 38c3 12-3 20 0 34M35 38c-3 12 3 20 0 34M44 36c3 10-3 16 0 26"
      fill="none"
      stroke="#f6c9ee"
      strokeWidth="2.6"
      strokeLinecap="round"
    />
    <path
      d="M6 36C6 18 17 6 30 6s24 12 24 30c-4 4-8 0-12 3c-4-3-8-3-12 0c-4-3-8-3-12 0c-4-3-8 1-12-3z"
      fill="#e59bd6"
    />
    <path d="M14 26c1-8 6-13 13-14" fill="none" stroke="#fbe3f6" strokeWidth="2.4" strokeLinecap="round" />
    <circle cx="24" cy="27" r="2" fill="#7a3a72" />
    <circle cx="36" cy="27" r="2" fill="#7a3a72" />
  </svg>
)

const octopus = (
  <svg viewBox="0 0 80 72">
    <g fill="none" stroke="#f08a6b" strokeWidth="7" strokeLinecap="round">
      <path d="M22 34c-8-2-14 0-18 6" />
      <path d="M58 34c8-2 14 0 18 6" />
      <path d="M26 40c-10 4-16 12-18 22" />
      <path d="M54 40c10 4 16 12 18 22" />
      <path d="M32 46c-6 8-6 14-2 20" />
      <path d="M48 46c6 8 6 14 2 20" />
    </g>
    <ellipse cx="40" cy="26" rx="19" ry="21" fill="#f08a6b" />
    <circle cx="33" cy="26" r="4.6" fill="#fff" />
    <circle cx="47" cy="26" r="4.6" fill="#fff" />
    <circle cx="34" cy="27" r="2.2" fill={INK} />
    <circle cx="46" cy="27" r="2.2" fill={INK} />
    <path d="M36 37c3 2.4 5 2.4 8 0" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
  </svg>
)

/* Le banc : six petits poissons, chacun à sa place (x, y) dans le dessin. */
const SHOAL: Array<[number, number, string]> = [
  [20, 14, '#ffcf7a'],
  [46, 10, '#ffb35c'],
  [34, 30, '#ffcf7a'],
  [62, 28, '#ffb35c'],
  [48, 48, '#ffcf7a'],
  [18, 44, '#ffb35c'],
]

const shoal = (
  <svg viewBox="0 0 90 60">
    {SHOAL.map(([x, y, fill]) => (
      <g key={`${x}-${y}`} transform={`translate(${x} ${y})`} fill={fill}>
        <path d="M8 0l8-6v12z" />
        <ellipse rx="10" ry="6" />
        <circle cx="-5" cy="-1.4" r="1.3" fill={INK} />
      </g>
    ))}
  </svg>
)

/* ✏️ Les cinq habitants cachés dans le noir. Pour en déplacer un, change `x` et `y` (0 = à gauche ou en haut, 1 = à droite ou en bas). */
const CREATURES: Creature[] = [
  { id: 'baleine', cry: 'La baleine !', x: 0.27, y: 0.27, size: 0.4, reach: 0.12, art: whale },
  { id: 'meduse', cry: 'La méduse !', x: 0.8, y: 0.23, size: 0.15, reach: 0.095, art: jellyfish },
  { id: 'tortue', cry: 'La tortue !', x: 0.63, y: 0.52, size: 0.22, reach: 0.095, art: turtle },
  { id: 'pieuvre', cry: 'La pieuvre !', x: 0.2, y: 0.76, size: 0.21, reach: 0.095, art: octopus },
  { id: 'poissons', cry: 'Le banc de poissons !', x: 0.8, y: 0.8, size: 0.26, reach: 0.1, art: shoal },
]

/** Ce qu'il reste à trouver, dit après chaque trouvaille. */
const LEFT = ['', 'Plus qu’un.', 'Encore deux.', 'Encore trois.', 'Encore quatre.']

const clamp = (value: number) => Math.min(1, Math.max(0, value))

/** Place le rond de lumière : la position et le rayon sont lus par la feuille de style. */
function aim(room: HTMLElement, at: { x: number; y: number }, found: number) {
  room.style.setProperty('--x', `${at.x * 100}%`)
  room.style.setProperty('--y', `${at.y * 100}%`)
  room.style.setProperty('--r', `${(BEAM + BEAM_GROWTH * found) * room.clientWidth}px`)
}

/** L'océan projeté sur le mur : l'eau, les rayons, les rochers, les algues, le corail, les bulles. */
function Sea() {
  return (
    <svg className="ocean__sea" viewBox="0 0 300 250" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="ocean-water" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1b7fb8" />
          <stop offset="0.5" stopColor="#0d4d86" />
          <stop offset="1" stopColor="#072a57" />
        </linearGradient>
      </defs>
      <rect width="300" height="250" fill="url(#ocean-water)" />
      <g className="ocean__rays" fill="#fff">
        <path d="M40 0h34L30 250h-60z" opacity="0.07" />
        <path d="M130 0h26l-6 250H90z" opacity="0.06" />
        <path d="M220 0h40l30 250h-70z" opacity="0.07" />
      </g>
      <path
        d="M0 14c20-8 40 8 60 0s40-8 60 0s40 8 60 0s40-8 60 0s40 8 60 0"
        fill="none"
        stroke="#bfe6ff"
        strokeOpacity="0.35"
        strokeWidth="2"
      />
      <path d="M0 214c30-22 60-10 86-26c26-16 50 8 78 2c30-6 44-30 76-22c24 6 40 20 60 14v68H0z" fill="#0a3466" />
      <path d="M0 232c40-12 80-4 120-10s90-12 180 0v28H0z" fill="#12497c" />
      <g fill="none" stroke="#2fa37f" strokeWidth="5" strokeLinecap="round">
        <path d="M96 246c-8-16 8-24 0-42s6-20 2-30" />
        <path d="M112 248c6-14-6-22 2-36" />
        <path d="M152 248c-4-10 4-16 0-26" />
        <path d="M254 246c-8-18 8-26 0-44s8-22 2-34" />
        <path d="M270 248c6-12-4-20 2-32" />
      </g>
      <path
        d="M196 246v-20m0 8c-8-2-10-8-10-14m10 8c8-2 10-6 10-12"
        fill="none"
        stroke="#e8748f"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M136 229l2.4 5.2l5.6.6l-4.2 3.8l1.2 5.6l-5-2.9l-5 2.9l1.2-5.6l-4.2-3.8l5.6-.6z" fill="#ffcf7a" />
      <g className="ocean__bubbles" fill="none" stroke="#d6f0ff" strokeOpacity="0.6" strokeWidth="1.4">
        <circle cx="150" cy="150" r="4" />
        <circle cx="158" cy="132" r="2.4" />
        <circle cx="48" cy="150" r="3" />
        <circle cx="236" cy="96" r="3.4" />
        <circle cx="118" cy="60" r="2.6" />
        <circle cx="204" cy="170" r="2.2" />
        <circle cx="262" cy="150" r="3" />
      </g>
      <g fill="#d6f0ff" fillOpacity="0.45">
        <circle cx="30" cy="104" r="1.2" />
        <circle cx="74" cy="128" r="1" />
        <circle cx="128" cy="98" r="1.3" />
        <circle cx="176" cy="74" r="1" />
        <circle cx="214" cy="126" r="1.2" />
        <circle cx="282" cy="64" r="1" />
        <circle cx="108" cy="172" r="1.1" />
        <circle cx="286" cy="186" r="1.2" />
      </g>
    </svg>
  )
}

/**
 * Allume l'océan : la salle est dans le noir, son doigt y promène un rond de lumière. Cinq habitants s'y cachent ;
 * quand la lumière reste un instant sur l'un d'eux, il s'allume pour de bon. Au cinquième, toute la salle s'éclaire.
 * On ne peut pas perdre, et un reflet indique où chercher si elle sèche.
 */
export function OceanGame({ onWin }: GameProps) {
  const room = useRef<HTMLDivElement>(null)
  /** La position de la lumière, tenue à jour sans repasser par React. */
  const light = useRef({ ...START })
  /** L'habitant sur lequel la lumière est posée, et depuis quand. */
  const hold = useRef<{ id: string; since: number } | null>(null)
  /** Les habitants trouvés, lisibles tout de suite ; `found` en est la copie affichée. */
  const foundNow = useRef<string[]>([])
  const awake = useRef(false)
  const lastFind = useRef(0)
  const [found, setFound] = useState<string[]>([])
  const [focus, setFocus] = useState<string | null>(null)
  const [glint, setGlint] = useState<string | null>(null)
  const [touched, setTouched] = useState(false)
  const lit = found.length >= CREATURES.length

  // Le rayon dépend de la largeur de la salle : on le recalcule si elle change.
  useLayoutEffect(() => {
    const place = () => room.current && aim(room.current, light.current, foundNow.current.length)
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [])

  // Plusieurs fois par seconde : la lumière est-elle posée sur quelqu'un ? Depuis assez longtemps ?
  useEffect(() => {
    if (lit) return
    const timer = window.setInterval(() => {
      const box = room.current
      if (!box || !awake.current) return
      const { x, y } = light.current
      const width = box.clientWidth
      const height = box.clientHeight
      const now = performance.now()
      const distance = (creature: Creature) => Math.hypot((x - creature.x) * width, (y - creature.y) * height)
      const hidden = CREATURES.filter((creature) => !foundNow.current.includes(creature.id))
      const target = hidden.find((creature) => distance(creature) < creature.reach * width)

      if (!target) {
        if (hold.current) {
          hold.current = null
          setFocus(null)
        }
      } else if (hold.current?.id !== target.id) {
        hold.current = { id: target.id, since: now }
        setFocus(target.id)
      } else if (now - hold.current.since >= DWELL) {
        hold.current = null
        foundNow.current = [...foundNow.current, target.id]
        lastFind.current = now
        setFound(foundNow.current)
        setFocus(null)
        setGlint(null)
        aim(box, light.current, foundNow.current.length)
        return
      }

      // Elle sèche : un reflet scintille sur l'habitant caché le plus proche de sa lumière.
      if (now - lastFind.current > GLINT_DELAY && hidden.length > 0) {
        const nearest = hidden.reduce((best, creature) => (distance(creature) < distance(best) ? creature : best))
        setGlint((current) => current ?? nearest.id)
      }
    }, 50)
    return () => window.clearInterval(timer)
  }, [lit])

  // Tous trouvés : on laisse la salle s'allumer avant d'annoncer la victoire.
  useEffect(() => {
    if (!lit) return
    const celebration = window.setTimeout(onWin, REVEAL)
    return () => window.clearTimeout(celebration)
  }, [lit, onWin])

  const moveTo = (x: number, y: number) => {
    light.current = { x: clamp(x), y: clamp(y) }
    if (room.current) aim(room.current, light.current, foundNow.current.length)
  }

  /** Premier geste : le petit doigt d'aide disparaît et le compte à rebours du reflet démarre. */
  const wake = () => {
    if (awake.current) return
    awake.current = true
    lastFind.current = performance.now()
    setTouched(true)
  }

  const follow = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const lift = event.pointerType === 'mouse' ? 0 : FINGER_OFFSET
    wake()
    moveTo((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height - lift)
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (lit) return
    // Le doigt peut déborder de la salle sans que la lumière le lâche.
    event.currentTarget.setPointerCapture(event.pointerId)
    follow(event)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (lit) return
    // À la souris, la lumière suit le pointeur sans cliquer ; au doigt, tant qu'il est posé.
    if (event.pointerType === 'mouse' || event.buttons > 0) follow(event)
  }

  // Au clavier : les flèches déplacent la lumière.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-KEY_STEP, 0],
      ArrowRight: [KEY_STEP, 0],
      ArrowUp: [0, -KEY_STEP],
      ArrowDown: [0, KEY_STEP],
    }
    const step = steps[event.key]
    if (!step || lit) return
    event.preventDefault()
    wake()
    moveTo(light.current.x + step[0], light.current.y + step[1])
  }

  const byId = (id: string | null) => CREATURES.find((creature) => creature.id === id)
  const focused = byId(focus)
  const hinted = focused ? undefined : byId(glint)
  const last = byId(found[found.length - 1] ?? null)

  const hint = lit
    ? 'Toute la salle s’allume.'
    : focused
      ? 'Ne bouge plus…'
      : hinted
        ? 'Un reflet scintille : va voir par là.'
        : last
          ? `${last.cry} ${LEFT[CREATURES.length - found.length]}`
          : touched
            ? 'Cherche dans le noir : ils sont cinq.'
            : 'Pose ton doigt et promène la lumière.'

  return (
    <>
      <div
        ref={room}
        className="ocean"
        data-lit={lit}
        role="group"
        tabIndex={0}
        aria-label="Une salle dans le noir. Promène la lumière avec ton doigt ou les flèches du clavier."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onKeyDown={onKeyDown}
        onContextMenu={(event) => event.preventDefault()}
      >
        <Sea />

        {CREATURES.map((creature) => (
          <span
            key={creature.id}
            className="ocean__creature"
            data-id={creature.id}
            data-found={found.includes(creature.id)}
            style={{ left: `${creature.x * 100}%`, top: `${creature.y * 100}%`, width: `${creature.size * 100}%` }}
            aria-hidden="true"
          >
            {creature.art}
          </span>
        ))}

        {/* Le noir, percé d'un rond de lumière là où elle pointe. */}
        <span className="ocean__dark" aria-hidden="true" />

        {/* Tant que la lumière reste posée sur un habitant, un anneau se referme autour de lui. */}
        {focused && (
          <svg
            key={focused.id}
            className="ocean__ring"
            viewBox="0 0 100 100"
            style={{
              left: `${focused.x * 100}%`,
              top: `${focused.y * 100}%`,
              width: `${(focused.reach * 2 + 0.06) * 100}%`,
            }}
            aria-hidden="true"
          >
            <circle cx="50" cy="50" r="46" />
          </svg>
        )}

        {hinted && (
          <span
            className="ocean__glint"
            style={{ left: `${hinted.x * 100}%`, top: `${hinted.y * 100}%` }}
            aria-hidden="true"
          >
            ✦
          </span>
        )}

        {!touched && (
          <span className="ocean__tip" aria-hidden="true">
            👆
          </span>
        )}

        {/* Vous deux, devant le mur : ils montent quand la salle s'allume. */}
        <span className="ocean__visitors" aria-hidden="true">
          <Cat />
          <Bear />
        </span>
      </div>

      <p className="ocean__list" aria-label={`${found.length} habitants trouvés sur ${CREATURES.length}`}>
        {CREATURES.map((creature) => (
          <span key={creature.id} data-on={found.includes(creature.id)} aria-hidden="true">
            {creature.art}
          </span>
        ))}
      </p>
      <p className="ocean__hint" aria-live="polite">
        {hint}
      </p>
    </>
  )
}
