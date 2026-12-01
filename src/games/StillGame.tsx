import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import type { GameProps } from './types'

type Item = {
  emoji: string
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
  { emoji: '☕', line: 'D’abord le thé, bien chaud.', x: 12, y: 57, size: 32, dish: true },
  { emoji: '🥐', line: 'Le croissant, encore tiède.', x: 34, y: 46, size: 36, dish: true },
  { emoji: '🍊', line: 'Une orange, pour les vitamines.', x: 53, y: 60, size: 30 },
  { emoji: '🍯', line: 'Du miel. Forcément.', x: 71, y: 45, size: 32 },
  { emoji: '🌷', line: 'Et une fleur, parce que c’est toi.', x: 89, y: 54, size: 34 },
]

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
  taste: 'Pas encore ! Il manque la fleur.',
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
                <span className="still__emoji">{item.emoji}</span>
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
