import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import type { GameProps } from './types'

type ArtKind = 'juice' | 'granola' | 'skyr'

type Item = {
  /** Un emoji, ou à défaut un petit dessin (voir `Art`) quand aucun emoji ne convient. */
  emoji?: string
  art?: ArtKind
  /** Ce que dit Winnie pendant qu'il le pose. */
  line: string
  /** Place sur le plateau, en pourcentage de sa largeur et de sa hauteur. */
  x: number
  y: number
  /** Taille de l'emoji, en pixels. */
  size: number
  /** Posé sur une petite assiette. */
  dish?: boolean
}

/* ✏️ Ce que Winnie pose sur le plateau, dans l'ordre, et ce qu'il dit à chaque fois. */
const ITEMS: Item[] = [
  { emoji: '☕', line: 'D’abord le café, bien chaud.', x: 12, y: 57, size: 32, dish: true },
  { emoji: '🥐', line: 'Le croissant, encore tiède.', x: 34, y: 46, size: 36, dish: true },
  { art: 'juice', line: 'Le jus de cranberry, bien frais.', x: 54, y: 58, size: 36 },
  { art: 'granola', line: 'Le granola, qui croustille.', x: 72, y: 45, size: 38 },
  { art: 'skyr', line: 'Et le skyr. Tout comme tu aimes.', x: 90, y: 57, size: 34 },
]

/** Les éléments dessinés, faute d'emoji qui convienne : le jus de cranberry, le bol de granola et le pot de skyr. Taille : 1em, comme un emoji. */
function Art({ kind }: { kind: ArtKind }) {
  if (kind === 'juice') {
    return (
      <svg viewBox="0 0 36 36" width="1em" height="1em">
        <defs>
          <linearGradient id="still-jus" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#d9305f" />
            <stop offset="0.5" stopColor="#b0123f" />
            <stop offset="1" stopColor="#7d0a2c" />
          </linearGradient>
        </defs>
        <path
          d="M8.5 4.5h19l-2.2 25.2a3 3 0 0 1-3 2.8h-8.6a3 3 0 0 1-3-2.8Z"
          fill="#f2f8fc"
          fillOpacity="0.8"
          stroke="#b4c6d2"
          strokeWidth="1"
        />
        <path d="M9.7 11h16.6l-1.6 18.4a2 2 0 0 1-2 1.9h-9.4a2 2 0 0 1-2-1.9Z" fill="url(#still-jus)" />
        <ellipse cx="18" cy="11" rx="8.3" ry="1.4" fill="#e7668c" />
        <path d="M12.4 13.8l1 13.6" stroke="#fff" strokeOpacity="0.5" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    )
  }
  if (kind === 'granola') {
    return (
      <svg viewBox="0 0 36 36" width="1em" height="1em">
        <defs>
          <linearGradient id="still-bol" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#4a9a7d" />
            <stop offset="0.45" stopColor="#2c6f59" />
            <stop offset="1" stopColor="#1a4a3c" />
          </linearGradient>
        </defs>
        {/* le granola, qui dépasse du bol */}
        <path d="M6 15.5c1-5.6 5.2-8.6 12-8.6s11 3 12 8.6Z" fill="#c98a3c" />
        <circle cx="11" cy="11.8" r="2.2" fill="#a8651f" />
        <circle cx="15" cy="9.6" r="2.4" fill="#e0aa5a" />
        <circle cx="19.6" cy="9.2" r="2.3" fill="#b9732a" />
        <circle cx="24.2" cy="11.2" r="2.2" fill="#e0aa5a" />
        <circle cx="13.6" cy="13.2" r="1.8" fill="#e7bd74" />
        <circle cx="21.6" cy="12.8" r="2" fill="#a8651f" />
        <circle cx="17.6" cy="12.6" r="1.6" fill="#f1d7a8" />
        <circle cx="22.2" cy="9.6" r="1.1" fill="#8f1d3a" />
        <circle cx="12.8" cy="10.4" r="1" fill="#8f1d3a" />
        <circle cx="18" cy="10.8" r="1" fill="#8f1d3a" />
        {/* le bol */}
        <path d="M4 15h28c0 9.6-6 15.6-14 15.6S4 24.6 4 15Z" fill="url(#still-bol)" />
        <path d="M4.4 15h27.2" stroke="#7fc1a6" strokeWidth="1.2" strokeLinecap="round" />
        <rect x="13" y="30" width="10" height="2.4" rx="1.2" fill="#1a4a3c" />
        <path d="M8.6 18.5c0.6 3.6 2.4 6.4 5 8" fill="none" stroke="#fff" strokeOpacity="0.3" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 36 36" width="1em" height="1em">
      <defs>
        <linearGradient id="still-pot" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.6" stopColor="#f3f6f8" />
          <stop offset="1" stopColor="#d5dee5" />
        </linearGradient>
      </defs>
      <path
        d="M7.5 10h21l-2.3 19.4a3 3 0 0 1-3 2.6H12.8a3 3 0 0 1-3-2.6Z"
        fill="url(#still-pot)"
        stroke="#bcc8d1"
        strokeWidth="0.9"
      />
      <rect x="5.5" y="6.5" width="25" height="4.6" rx="2.3" fill="#3b78c2" />
      <rect x="5.5" y="6.5" width="25" height="1.8" rx="0.9" fill="#fff" opacity="0.3" />
      <text
        x="18"
        y="23"
        textAnchor="middle"
        fontSize="8.6"
        fontWeight="800"
        fontFamily="'Figtree Variable', system-ui, sans-serif"
        fill="#2c5f9e"
      >
        skyr
      </text>
      <path d="M11 27q3.5-2 7 0t7 0" fill="none" stroke="#3b78c2" strokeWidth="1.2" strokeLinecap="round" opacity="0.7" />
    </svg>
  )
}

/* Ce qu'il dit quand elle touche l'écran, à tour de rôle. */
const SCOLDS = [
  'Hé ! J’ai dit : ne bouge pas.',
  'Les mains sous la couette !',
  'Tut tut. On ne touche à rien.',
  'Encore ? Je remporte ça en cuisine.',
]

/* Les pièges : chacun apparaît pendant que Winnie apporte l'élément suivant, et a sa propre réplique. */
type Bait = 'help' | 'croissant' | 'notif' | 'taste'
const BAITS: Record<number, Bait> = { 1: 'help', 2: 'croissant', 3: 'notif', 4: 'taste' }
const BAIT_SCOLDS: Record<Bait, string> = {
  help: 'Raté ! Je m’occupe de tout, j’ai dit.',
  croissant: 'Pas touche au croissant !',
  notif: 'C’était un piège. Ne bouge pas !',
  taste: 'Pas encore ! Il manque le skyr.',
}

/** Petit temps avant le premier élément, pour lire la consigne, en millisecondes. */
const INTRO = 900
/** Temps sans toucher l'écran qu'il faut pour que Winnie pose un élément. */
const STEP = 1600
/** Temps pendant lequel il râle avant de s'y remettre. */
const SCOLD = 1500

/** En français, pas de retour à la ligne juste avant « ! », « ? » ou « : ». */
const tidy = (text: string) => text.replace(/ ([!?:])/g, ' $1')

/**
 * Le jeu où il ne faut rien faire : Winnie pose le petit-déjeuner sur le plateau, un élément à la fois,
 * tant qu'elle ne touche pas l'écran. Si elle touche (les pièges sont là pour ça), il râle et remporte
 * ce qu'il venait de poser. On ne peut pas perdre : ça rallonge juste un peu.
 */
export function StillGame({ onWin }: GameProps) {
  /** Nombre d'éléments déjà posés sur le plateau. */
  const [placed, setPlaced] = useState(0)
  /** Vrai pendant que Winnie apporte l'élément suivant. */
  const [delivering, setDelivering] = useState(false)
  /** Les éléments qui repartent en cuisine, le temps de leur petite animation. */
  const [leaving, setLeaving] = useState<number[]>([])
  /** Nombre de fois où elle a touché l'écran. */
  const [moves, setMoves] = useState(0)
  const [scold, setScold] = useState<string | null>(null)
  const resume = useRef<number | undefined>(undefined)
  const win = useRef(onWin)
  const done = placed >= ITEMS.length

  useEffect(() => {
    win.current = onWin
  })

  // Le départ, après un petit temps pour lire la consigne.
  useEffect(() => {
    resume.current = window.setTimeout(() => setDelivering(true), INTRO)
    return () => window.clearTimeout(resume.current)
  }, [])

  // Tant qu'elle ne touche à rien, un élément se pose toutes les STEP millisecondes.
  useEffect(() => {
    if (!delivering || done) return
    const timer = window.setTimeout(() => setPlaced((count) => count + 1), STEP)
    return () => window.clearTimeout(timer)
  }, [delivering, placed, done])

  useEffect(() => {
    if (!done) return
    const timer = window.setTimeout(() => win.current(), 700)
    return () => window.clearTimeout(timer)
  }, [done])

  /** Elle a touché l'écran : Winnie râle, remporte ce qu'il était en train de poser, puis s'y remet. */
  const flinch = (bait?: Bait) => {
    if (done) return
    window.clearTimeout(resume.current)
    setScold(bait ? BAIT_SCOLDS[bait] : SCOLDS[moves % SCOLDS.length])
    setMoves(moves + 1)
    if (delivering) {
      // L'élément en route fait demi-tour, et le dernier posé repart avec lui.
      setLeaving(placed > 0 ? [placed, placed - 1] : [placed])
      setPlaced(Math.max(0, placed - 1))
      setDelivering(false)
    }
    resume.current = window.setTimeout(() => {
      setScold(null)
      setLeaving([])
      setDelivering(true)
    }, SCOLD)
  }

  const baitOf = (target: EventTarget) =>
    (target as HTMLElement).closest<HTMLElement>('[data-bait]')?.dataset.bait as Bait | undefined

  const bait = delivering && !done ? BAITS[placed] : undefined
  const line = scold ?? (done ? 'Et voilà. Bon appétit !' : delivering ? ITEMS[placed].line : 'Ne bouge pas. Je m’occupe de tout.')
  const hint = done
    ? moves === 0
      ? 'Pas un geste : bravo.'
      : `Tu as bougé ${moves === 1 ? 'une' : moves} fois, mais c’est servi quand même.`
    : moves === 0
      ? 'Ne touche à rien…'
      : `Ne touche à rien… (déjà ${moves} geste${moves > 1 ? 's' : ''})`

  return (
    <>
      <div
        className="still"
        data-scold={scold !== null}
        data-done={done}
        onPointerDown={(event: PointerEvent<HTMLDivElement>) => flinch(baitOf(event.target))}
        // Au clavier (pas de pointeur) : valider un élément compte aussi comme un geste.
        onClick={(event: MouseEvent<HTMLDivElement>) => {
          if (event.detail === 0) flinch(baitOf(event.target))
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        <span className="still__bear" key={`ours-${moves}`} data-upset={scold !== null} aria-hidden="true">
          🧸
        </span>
        <p className="still__bubble" key={line} data-scold={scold !== null} role="status">
          {tidy(line)}
        </p>

        {bait === 'notif' && (
          <span className="still__notif" data-bait="notif" aria-hidden="true">
            <span className="still__notif-icon">💬</span>
            <span>
              <strong>Winnie</strong>
              Vite, touche ici pour répondre
            </span>
          </span>
        )}
        {bait === 'help' && (
          <span className="still__bait" data-bait="help" aria-hidden="true">
            Aider Winnie
          </span>
        )}
        {bait === 'taste' && (
          <span className="still__bait" data-bait="taste" aria-hidden="true">
            Goûter tout de suite
          </span>
        )}

        <div className="still__tray">
          {ITEMS.map((item, index) => {
            const state = leaving.includes(index)
              ? 'leaving'
              : index < placed
                ? 'placed'
                : index === placed && delivering
                  ? 'coming'
                  : null
            if (!state) return null
            // Le piège du croissant : une fois posé, il gigote pour donner envie d'y toucher.
            const tease = bait === 'croissant' && item.emoji === '🥐' && state === 'placed'
            return (
              <span
                key={index}
                className="still__item"
                data-state={state}
                data-dish={item.dish}
                data-bait={tease ? 'croissant' : undefined}
                style={
                  { left: `${item.x}%`, top: `${item.y}%`, fontSize: item.size, '--step': `${STEP}ms` } as CSSProperties
                }
                aria-hidden="true"
              >
                <span className="still__emoji">{item.art ? <Art kind={item.art} /> : item.emoji}</span>
              </span>
            )
          })}
        </div>

        {/* La jauge du « sans bouger » : elle se remplit pendant que Winnie apporte un élément. */}
        <span className="still__timer" aria-hidden="true">
          {delivering && !done && <span key={placed} style={{ animationDuration: `${STEP}ms` }} />}
        </span>
      </div>

      <p className="still__hint" aria-live="polite">
        {tidy(hint)}
      </p>
      <p className="game__count">
        {placed} / {ITEMS.length}
      </p>
    </>
  )
}
