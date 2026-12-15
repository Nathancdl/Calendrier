import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import type { GameProps } from './types'

type Side = 'left' | 'right'
type Line = { by: 'her' | 'him'; text: string }
type Card = {
  emoji: string
  /** Ce qu'il faut classer. */
  label: string
  /** Le bon côté ; 'both' quand vous n'étiez pas d'accord : les deux sont acceptés. */
  side: Side | 'both'
  when: string
  /** Votre échange, tel quel. */
  lines: Line[]
}

/*
 * ✏️ Les cartes, dans l'ordre. Les répliques sont vos vrais messages de l'automne, recopiés tels quels
 * (fautes de frappe comprises) et vérifiés dans la conversation, avec qui les a écrits ('her' = elle, 'him' = toi).
 * Les cartes du jeu des green flags du 15 (le retard, les chaussures bateau, la douche) n'ont pas été reprises ;
 * le Red Star revient, mais avec un autre échange. Le PSG, les CRS et le Red Star ont été ajoutés à ta demande.
 * Deux côtés ne sont pas dits tels quels dans vos messages, ils sont déduits : le granola (« courses de bobo »)
 * et les framboises d'octobre (son propre argument pour la banane : ça vient de loin, donc pas de gauche).
 */
const CARDS: Card[] = [
  {
    emoji: '🥕',
    label: 'Avoir des panais dans son frigo',
    side: 'left',
    when: '5 octobre',
    lines: [
      { by: 'her', text: 'C’est de gauche d’avoir des panais dans son frigo non !' },
      { by: 'him', text: 'En vrai je penses que oui' },
    ],
  },
  {
    emoji: '🚓',
    label: 'Caillasser les CRS avec ses panais',
    side: 'left',
    when: '5 octobre',
    lines: [
      { by: 'him', text: 'Je pense que ça va dépendre de ce que tu en fais' },
      { by: 'her', text: 'Je vais en faire de quoi caillasser les CRS' },
      { by: 'him', text: 'C’est extreme gauche ça' },
    ],
  },
  {
    emoji: '🗂️',
    label: 'Mettre les gens dans des cases',
    side: 'right',
    when: '5 octobre',
    lines: [{ by: 'him', text: 'Vraiment un truc de droite de mettre des gens dans des cases 😅' }],
  },
  {
    emoji: '🍌',
    label: 'La banane',
    side: 'both',
    when: '5 octobre',
    lines: [
      { by: 'him', text: 'Eh oh je te permet pas c’est de gauche la banane en plus' },
      { by: 'her', text: 'C’est pas trop de gauche ça vient de super loin' },
      { by: 'him', text: 'Tu marques un point en vrai mdr' },
    ],
  },
  {
    emoji: '🍓',
    label: 'Des framboises en octobre',
    side: 'right',
    when: '20 octobre',
    lines: [
      { by: 'her', text: 'J’adore l’ecologie mais j’adore aussi les framboises en octobre finalement' },
      { by: 'him', text: 'Ouai ouai l’écologie hein a d’autres 😂' },
    ],
  },
  {
    emoji: '🥣',
    label: 'Le granola de quinoa',
    side: 'left',
    when: '20 octobre',
    lines: [
      { by: 'her', text: 'Le granola de quinoa, elle nous fait chier celle la avec ses courses de bobo 🤣' },
      { by: 'him', text: 'Nan ça va tu le mange pas avec du lait de soja non plus' },
    ],
  },
  {
    emoji: '🫵',
    label: 'Accuser les gens',
    side: 'right',
    when: '6 octobre',
    lines: [
      { by: 'him', text: 'Aller arrête de mytho 😂' },
      { by: 'her', text: 'C’est de droite d’accuser les gens 🤣' },
    ],
  },
  {
    // Ton résumé de « L'Écume des jours », le livre dont l'héroïne porte son prénom.
    emoji: '📖',
    label: 'Une lépreuse qui trouve l’amour',
    side: 'left',
    when: '5 octobre',
    lines: [
      { by: 'him', text: 'Une lépreuse qui trouve l’amour quoi' },
      { by: 'him', text: 'C’est de gauche ça' },
      { by: 'her', text: 'Pas une lepreuse mais y’a de l’idée 🤣' },
    ],
  },
  {
    emoji: '🗼',
    label: 'Être pour le PSG',
    side: 'right',
    when: '5 octobre',
    lines: [
      { by: 'him', text: 'Être pour le psg c’est extrême droite' },
      { by: 'her', text: 'C’est vrai mais en réalité jsuis ultra fan du redstar je connais toute l’histoire du club' },
    ],
  },
  {
    emoji: '⭐',
    label: 'Le Red Star',
    side: 'left',
    when: '5 octobre',
    lines: [
      { by: 'him', text: 'Red star c’est plus que extrême droite' },
      { by: 'her', text: 'Tu connaia zero l’histoire du club' },
      { by: 'her', text: 'C’est un club ultra à gauche' },
    ],
  },
  {
    emoji: '🦞',
    label: 'Mourir à cause d’un homard',
    side: 'right',
    when: '14 octobre',
    lines: [
      { by: 'her', text: 'C’est grave de droite' },
      { by: 'him', text: 'Mourir à cause de homard de zinzin mdr' },
      { by: 'her', text: 'La mort qui coute trop cher mdrr' },
    ],
  },
  {
    emoji: '🌉',
    label: 'La rive gauche',
    side: 'both',
    when: '30 septembre',
    lines: [
      { by: 'her', text: 'La rive gauche ça me tend' },
      { by: 'him', text: 'La phrase de fou' },
      { by: 'her', text: 'On est des banlieusards dans l’ame que veux-tu 😂' },
    ],
  },
  {
    emoji: '🎭',
    label: 'Adorer exagérer',
    side: 'left',
    when: '7 octobre',
    lines: [
      { by: 'her', text: 'En fait j’adore exagerer surtout 🤣' },
      { by: 'him', text: 'Comportement de gauche ça 😂' },
    ],
  },
  {
    emoji: '☝️',
    label: 'Dire que l’exagération, c’est de gauche',
    side: 'right',
    when: '7 octobre',
    lines: [{ by: 'her', text: 'Trop de droite de dire que l’exageration c’est de gauche 🤣' }],
  },
  {
    emoji: '🤷',
    label: 'Finir apolitique',
    side: 'right',
    when: '7 octobre',
    lines: [
      { by: 'him', text: '😂😂 toujours plus je vais finir apolitique mais tu dis que c’est de droite c’est sans fin' },
    ],
  },
  {
    emoji: '❤️',
    label: 'Dire que tu me manques',
    side: 'left',
    when: '6 octobre',
    lines: [
      { by: 'him', text: 'Bah oui c’est vrai, c’est de gauche tu penses ?' },
      { by: 'her', text: 'C’est un peu de gauche' },
      { by: 'him', text: 'Bah alors je suis de gauche mdr vu que tu me manques' },
    ],
  },
]

/** Part de la largeur de la scène à dépasser pour que la carte parte de ce côté. */
const THRESHOLD = 0.22
/** Durées, en millisecondes : la carte qui s'envole, puis le temps de lire le dernier échange. */
const FLY = 260
const END = 2600

const NAMES: Record<Side, string> = { left: 'De gauche', right: 'De droite' }

type Phase = 'deal' | 'leaving' | 'verdict'

/**
 * De droite ou de gauche ? Votre running gag d'octobre : tout se classe à droite ou à gauche. Elle fait glisser
 * chaque carte du bon côté (ou touche un bouton, ou une flèche du clavier). Du mauvais côté, la carte revient
 * et elle retente ; du bon, votre vrai échange s'affiche. On ne peut pas perdre.
 */
export function SwipeGame({ onWin }: GameProps) {
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('deal')
  /** Le côté où la carte est partie. */
  const [picked, setPicked] = useState<Side>('left')
  /** Le mauvais côté déjà tenté sur cette carte. */
  const [missed, setMissed] = useState<Side | null>(null)
  /** Compte les ratés, pour rejouer le petit « non » de la carte. */
  const [shakes, setShakes] = useState(0)

  const cardRef = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: number; start: number; dx: number; width: number } | null>(null)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])

  const card = CARDS[index]
  const last = index === CARDS.length - 1

  const later = (action: () => void, delay: number) => {
    timers.current.push(window.setTimeout(action, delay))
  }

  /** Remet la carte droite, au milieu. */
  const recenter = () => {
    const element = cardRef.current
    if (!element) return
    element.style.transition = ''
    element.style.transform = ''
    element.style.setProperty('--pull', '0')
  }

  /** Elle a choisi un côté : la carte s'envole si c'est le bon, sinon elle revient. */
  const settle = (side: Side) => {
    if (phase !== 'deal') return
    if (card.side !== 'both' && card.side !== side) {
      recenter()
      setMissed(side)
      setShakes((count) => count + 1)
      return
    }
    const element = cardRef.current
    if (element) {
      const sign = side === 'left' ? -1 : 1
      element.style.transition = `transform ${FLY}ms ease-in, opacity ${FLY}ms ease-in`
      element.style.transform = `translateX(${sign * 135}%) rotate(${sign * 18}deg)`
      element.style.opacity = '0'
      element.style.setProperty('--pull', String(sign))
    }
    setPicked(side)
    setPhase('leaving')
    later(() => {
      setPhase('verdict')
      if (last) later(onWin, END)
    }, FLY)
  }

  const next = () => {
    if (phase !== 'verdict' || last) return
    setIndex(index + 1)
    setMissed(null)
    setPhase('deal')
  }

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    if (phase !== 'deal' || drag.current) return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const element = event.currentTarget
    element.setPointerCapture(event.pointerId)
    element.style.transition = 'none'
    const width = element.parentElement?.clientWidth ?? 300
    drag.current = { id: event.pointerId, start: event.clientX, dx: 0, width }
  }

  const onMove = (event: PointerEvent<HTMLDivElement>) => {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    current.dx = event.clientX - current.start
    const pull = Math.max(-1, Math.min(1, current.dx / (current.width * THRESHOLD)))
    const element = event.currentTarget
    element.style.transform = `translateX(${current.dx.toFixed(1)}px) rotate(${(current.dx / 16).toFixed(2)}deg)`
    element.style.setProperty('--pull', pull.toFixed(2))
  }

  const onUp = (event: PointerEvent<HTMLDivElement>, cancelled = false) => {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    drag.current = null
    if (!cancelled && Math.abs(current.dx) >= current.width * THRESHOLD) {
      settle(current.dx < 0 ? 'left' : 'right')
      return
    }
    recenter()
  }

  const hint =
    phase === 'verdict'
      ? ''
      : missed
        ? 'Raté. Réessaie, tu connais la réponse.'
        : index === 0
          ? 'Fais glisser la carte, ou touche un bouton.'
          : ''

  return (
    <div
      className="swipe"
      data-phase={phase}
      data-index={index}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        if (!event.repeat) settle(event.key === 'ArrowLeft' ? 'left' : 'right')
      }}
    >
      <div className="swipe__stage">
        <span className="swipe__count">
          {index + 1} / {CARDS.length}
        </span>

        {phase === 'verdict' ? (
          <div className="swipe__verdict" key={`verdict-${index}`}>
            <p className="swipe__ruling" data-side={card.side === 'both' ? 'both' : picked}>
              <strong>{card.side === 'both' ? 'Ça se discute' : NAMES[picked]}</strong>
              <span>{card.label}</span>
            </p>
            {/* Vos messages : les siens à droite, les tiens à gauche, comme dans l'histoire du 1er. */}
            <div className="swipe__thread" role="status">
              {card.lines.map((line, position) => (
                <p
                  key={position}
                  className="story__bubble"
                  data-from={line.by}
                  style={{ animationDelay: `${position * 0.4}s` }}
                >
                  {line.text}
                </p>
              ))}
            </div>
            <p className="swipe__when">{card.when}</p>
          </div>
        ) : (
          <>
            <span className="swipe__side" data-side="left" data-missed={missed === 'left'} aria-hidden="true">
              Gauche
            </span>
            <span className="swipe__side" data-side="right" data-missed={missed === 'right'} aria-hidden="true">
              Droite
            </span>
            {!last && <div className="swipe__under" aria-hidden="true" />}
            <div
              key={`card-${index}`}
              ref={cardRef}
              className="swipe__card"
              style={{ '--pull': 0 } as CSSProperties}
              onPointerDown={onDown}
              onPointerMove={onMove}
              onPointerUp={(event) => onUp(event)}
              onPointerCancel={(event) => onUp(event, true)}
            >
              <div key={shakes} className="swipe__face" data-shake={shakes > 0 && missed !== null}>
                <span className="swipe__stamp" data-side="left" aria-hidden="true">
                  De gauche
                </span>
                <span className="swipe__stamp" data-side="right" aria-hidden="true">
                  De droite
                </span>
                <span className="swipe__emoji" aria-hidden="true">
                  {card.emoji}
                </span>
                <p className="swipe__label">{card.label}</p>
              </div>
            </div>
          </>
        )}
      </div>

      <div className="swipe__actions">
        {phase !== 'verdict' ? (
          (['left', 'right'] as const).map((side) => (
            <button
              key={`${index}-${side}`}
              type="button"
              className="swipe__button"
              data-side={side}
              data-state={missed === side ? 'wrong' : 'idle'}
              aria-disabled={missed === side || phase !== 'deal'}
              onClick={() => {
                if (missed !== side) settle(side)
              }}
            >
              {side === 'left' ? '← De gauche' : 'De droite →'}
            </button>
          ))
        ) : last ? null : (
          <button type="button" className="swipe__button" data-wide="true" onClick={next}>
            Carte suivante
          </button>
        )}
      </div>

      <p className="swipe__hint" aria-live="polite">
        {hint}
      </p>
    </div>
  )
}
