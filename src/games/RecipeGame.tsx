import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { Bear } from './Bibs'
import type { GameProps } from './types'

type Kind = 'chocolat' | 'beurre' | 'sucre' | 'oeuf' | 'farine'

type Ingredient = {
  kind: Kind
  /** La ligne telle qu'elle est écrite sur la recette. */
  recipe: string
  /** La quantité à atteindre, et ce qu'ajoute chaque toucher. */
  total: number
  step: number
  unit: string
  /** Ce que demande Winnie. */
  ask: string
  name: string
}

/*
 * ✏️ La recette. PROVISOIRE : ce sont les quantités d'un gâteau au chocolat classique,
 * à remplacer par celles de sa vraie recette. `total` doit être un multiple de `step`.
 */
const INGREDIENTS: Ingredient[] = [
  { kind: 'chocolat', recipe: '200 g de chocolat', total: 200, step: 50, unit: ' g', ask: 'Combien de chocolat, cheffe ?', name: 'chocolat' },
  { kind: 'beurre', recipe: '150 g de beurre', total: 150, step: 50, unit: ' g', ask: 'Et le beurre ?', name: 'beurre' },
  { kind: 'sucre', recipe: '150 g de sucre', total: 150, step: 50, unit: ' g', ask: 'Le sucre, maintenant.', name: 'sucre' },
  { kind: 'oeuf', recipe: '4 œufs', total: 4, step: 1, unit: '', ask: 'Combien d’œufs ?', name: 'œuf' },
  { kind: 'farine', recipe: '50 g de farine', total: 50, step: 25, unit: ' g', ask: 'Et pour finir, la farine.', name: 'farine' },
]

const PRAISE = ['Parfait !', 'Bravo cheffe !', 'Exactement.', 'Pile ce qu’il faut.', 'Tu connais ta recette.']
/** Nombre maximal de touchers pour un ingrédient : au-delà, c'est forcément trop. */
const MAX_TAPS = 9
/** Nombre de tours de cuillère pour une pâte bien lisse. */
const TURNS = 4
/** Temps de cuisson à l'écran, en millisecondes. */
const BAKE = 2600

type Phase = 'count' | 'stir' | 'bake' | 'baking' | 'done'
type Tone = 'say' | 'good' | 'bad'
type Piece = { id: number; batch: number; kind: Kind; x: number; y: number; turn: number }

/** En français, pas de retour à la ligne juste avant « ! », « ? » ou « : ». */
const tidy = (text: string) => text.replace(/ ([!?:])/g, ' $1')

/** La toque de Winnie. */
function Toque() {
  return (
    <svg className="recipe__toque" viewBox="0 0 40 28" aria-hidden="true">
      <g fill="#fff" stroke="#d9cfc0" strokeWidth="1">
        <circle cx="11" cy="12" r="8" />
        <circle cx="29" cy="12" r="8" />
        <circle cx="20" cy="9" r="9" />
        <rect x="9" y="15" width="22" height="11" rx="2" />
      </g>
      <path d="M10 21h20" stroke="#d9cfc0" strokeWidth="1" />
    </svg>
  )
}

/** Le four, vu de face : le gâteau gonfle derrière la vitre. */
function Oven({ done }: { done: boolean }) {
  return (
    <svg className="recipe__oven" data-done={done} viewBox="0 0 150 150" aria-hidden="true">
      <rect x="6" y="6" width="138" height="138" rx="14" fill="#4a424d" />
      <rect x="6" y="6" width="138" height="30" rx="14" fill="#5d5461" />
      <circle cx="34" cy="21" r="6" fill="#2b1a22" />
      <circle cx="56" cy="21" r="6" fill="#2b1a22" />
      <rect x="92" y="15" width="34" height="12" rx="4" fill="#2b1a22" />
      <text x="109" y="24.5" textAnchor="middle" fontSize="9" fontWeight="700" fill="#ffcf7a">
        {done ? 'DING' : '180°'}
      </text>
      <rect x="20" y="46" width="110" height="84" rx="9" fill="#2b1a22" />
      <rect className="recipe__heat" x="20" y="46" width="110" height="84" rx="9" fill="#f08a2c" />
      <path d="M26 112h98" stroke="#8d8d92" strokeWidth="2" />
      <g className="recipe__cake">
        <path d="M49 110V92q0-8 8-8h36q8 0 8 8v18Z" fill="#6b3d20" />
        <path d="M49 96q0-12 12-12h28q12 0 12 12" fill="#8a5330" />
      </g>
      <path d="M44 108h62l-3 10H47Z" fill="#b9b9bf" />
      <path d="M26 52l14 0l-12 40l-8 0Z" fill="#fff" opacity="0.12" />
    </svg>
  )
}

/**
 * Suivre la recette pas à pas, comme dans les jeux de cuisine de l'enfance : compter les ingrédients
 * en lisant la recette, mélanger en faisant des ronds dans le saladier, puis enfourner.
 * « Tu diriges, je touille » : Winnie pose les questions et applaudit. Une erreur se corrige, rien ne se rate.
 */
export function RecipeGame({ onWin }: GameProps) {
  const [phase, setPhase] = useState<Phase>('count')
  /** L'ingrédient en cours, et le nombre de fois où elle l'a ajouté. */
  const [index, setIndex] = useState(0)
  const [count, setCount] = useState(0)
  const [pieces, setPieces] = useState<Piece[]>([])
  const [line, setLine] = useState({ text: INGREDIENTS[0].ask, tone: 'say' as Tone, id: 0 })
  /** Vrai le temps que Winnie félicite, entre deux ingrédients. */
  const [busy, setBusy] = useState(false)
  /** Avancement du mélange, de 0 à 1, et angle de la cuillère. */
  const [mixed, setMixed] = useState(0)
  const [spoon, setSpoon] = useState(-40)
  const turned = useRef(0)
  const lastAngle = useRef<number | null>(null)
  const ids = useRef(0)
  const timers = useRef<number[]>([])
  const ingredient = INGREDIENTS[index]

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])

  const later = (action: () => void, delay: number) => {
    timers.current.push(window.setTimeout(action, delay))
  }

  const say = (text: string, tone: Tone = 'say') => {
    ids.current += 1
    setLine({ text, tone, id: ids.current })
  }

  /* ---------- Étape 1 : compter ---------- */

  const add = () => {
    if (phase !== 'count' || busy || count >= MAX_TAPS) return
    ids.current += 1
    // Chaque morceau tombe à un endroit au hasard du saladier.
    const angle = Math.random() * Math.PI * 2
    const reach = Math.sqrt(Math.random()) * 34
    const piece: Piece = {
      id: ids.current,
      batch: index,
      kind: ingredient.kind,
      x: 50 + Math.cos(angle) * reach,
      y: 50 + Math.sin(angle) * reach,
      turn: Math.round(Math.random() * 360),
    }
    setPieces((list) => [...list, piece])
    setCount(count + 1)
  }

  const validate = () => {
    if (phase !== 'count' || busy) return
    const amount = count * ingredient.step
    if (amount < ingredient.total) {
      say('Il en manque. Relis la recette.', 'bad')
      return
    }
    if (amount > ingredient.total) {
      say('Trop ! Je retire tout, on recompte.', 'bad')
      setPieces((list) => list.filter((piece) => piece.batch !== index))
      setCount(0)
      return
    }
    say(PRAISE[index % PRAISE.length], 'good')
    setBusy(true)
    later(() => {
      setBusy(false)
      setCount(0)
      if (index + 1 < INGREDIENTS.length) {
        setIndex(index + 1)
        say(INGREDIENTS[index + 1].ask)
      } else {
        setPhase('stir')
        say('À toi de diriger : fais des ronds dans le saladier.')
      }
    }, 900)
  }

  /* ---------- Étape 2 : touiller ---------- */

  const stir = (degrees: number) => {
    if (phase !== 'stir') return
    const before = turned.current
    turned.current += Math.abs(degrees)
    const goal = 360 * TURNS
    setMixed(Math.min(1, turned.current / goal))
    if (before < goal / 2 && turned.current >= goal / 2) say('Encore, il reste des grumeaux.')
    if (before < goal && turned.current >= goal) {
      setPhase('bake')
      say('Bien lisse ! On enfourne, cheffe ?', 'good')
    }
  }

  /** Angle du doigt autour du centre du saladier, en degrés. */
  const angleOf = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return (
      (Math.atan2(event.clientY - (box.top + box.height / 2), event.clientX - (box.left + box.width / 2)) * 180) / Math.PI
    )
  }

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (phase !== 'stir') return
    event.currentTarget.setPointerCapture(event.pointerId)
    lastAngle.current = angleOf(event)
    setSpoon(lastAngle.current)
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (phase !== 'stir' || lastAngle.current === null) return
    const angle = angleOf(event)
    let delta = angle - lastAngle.current
    if (delta > 180) delta -= 360
    if (delta < -180) delta += 360
    lastAngle.current = angle
    setSpoon(angle)
    stir(delta)
  }

  const release = () => {
    lastAngle.current = null
  }

  // Au clavier : chaque appui donne un sixième de tour.
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (phase !== 'stir' || ![' ', 'Enter', 'ArrowRight', 'ArrowLeft'].includes(event.key)) return
    event.preventDefault()
    setSpoon((angle) => angle + 60)
    stir(60)
  }

  /* ---------- Étape 3 : le four ---------- */

  const bake = () => {
    if (phase !== 'bake') return
    setPhase('baking')
    say('Ça sent déjà bon…')
    later(() => {
      setPhase('done')
      say('Et voilà, cheffe !', 'good')
      later(onWin, 1200)
    }, BAKE)
  }

  const stars = phase === 'count' ? 0 : phase === 'stir' ? 1 : phase === 'done' ? 3 : 2
  const stepName = phase === 'count' ? 'Les ingrédients' : phase === 'stir' ? 'Le mélange' : 'La cuisson'
  const inOven = phase === 'baking' || phase === 'done'

  return (
    <div className="recipe" data-phase={phase}>
      <div className="recipe__top">
        <span className="recipe__chef" key={`chef-${line.id}`} data-tone={line.tone} aria-hidden="true">
          <Toque />
          <Bear />
        </span>
        <p className="recipe__bubble" key={line.id} data-tone={line.tone} role="status">
          {tidy(line.text)}
        </p>
      </div>

      <p className="recipe__step">
        <span>
          Étape {Math.min(3, stars + 1)} sur 3 · {stepName}
        </span>
        <span className="recipe__stars" aria-label={`${stars} étape${stars > 1 ? 's' : ''} réussie${stars > 1 ? 's' : ''} sur 3`}>
          {[0, 1, 2].map((star) => (
            <span key={star} data-on={star < stars} aria-hidden="true">
              ★
            </span>
          ))}
        </span>
      </p>

      <div className="recipe__work">
        <div className="recipe__card">
          <p className="recipe__name">Gâteau au chocolat</p>
          <ul>
            {INGREDIENTS.map((item, position) => (
              <li
                key={item.kind}
                data-state={
                  phase !== 'count' || position < index ? 'done' : position === index ? 'current' : 'todo'
                }
              >
                {item.recipe}
              </li>
            ))}
          </ul>
        </div>

        {inOven ? (
          <Oven done={phase === 'done'} />
        ) : (
          <div
            className="recipe__bowl"
            style={{ '--mix': mixed, '--spoon': `${spoon}deg` } as CSSProperties}
            role={phase === 'stir' ? 'slider' : undefined}
            tabIndex={phase === 'stir' ? 0 : undefined}
            aria-label={phase === 'stir' ? 'Le saladier : fais des ronds pour mélanger' : undefined}
            aria-valuemin={phase === 'stir' ? 0 : undefined}
            aria-valuemax={phase === 'stir' ? 100 : undefined}
            aria-valuenow={phase === 'stir' ? Math.round(mixed * 100) : undefined}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={release}
            onPointerCancel={release}
            onKeyDown={onKeyDown}
            onContextMenu={(event) => event.preventDefault()}
          >
            <span className="recipe__pieces" aria-hidden="true">
              {pieces.map((piece) => (
                <i
                  key={piece.id}
                  className="recipe__piece"
                  data-kind={piece.kind}
                  style={{ left: `${piece.x}%`, top: `${piece.y}%`, rotate: `${piece.turn}deg` }}
                />
              ))}
            </span>
            <span className="recipe__batter" aria-hidden="true" />
            {phase !== 'count' && <span className="recipe__spoon" aria-hidden="true" />}
          </div>
        )}
      </div>

      <div className="recipe__controls">
        {phase === 'count' && (
          <>
            <button type="button" className="recipe__add" onClick={add} aria-label={`Ajouter : ${ingredient.name}`}>
              <i className="recipe__piece" data-kind={ingredient.kind} aria-hidden="true" />+ {ingredient.step}
              {ingredient.unit}
            </button>
            <output className="recipe__amount" aria-label="Quantité dans le saladier">
              {count * ingredient.step}
              {ingredient.unit}
            </output>
            <button type="button" className="recipe__ok" onClick={validate}>
              C’est bon
            </button>
          </>
        )}
        {phase === 'stir' && (
          <p className="recipe__tip">
            Fais des ronds avec ton doigt
            <span className="recipe__gauge" aria-hidden="true">
              <span style={{ width: `${mixed * 100}%` }} />
            </span>
          </p>
        )}
        {phase === 'bake' && (
          <button type="button" className="button recipe__bake" onClick={bake}>
            Au four !
          </button>
        )}
        {inOven && <p className="recipe__tip">{phase === 'done' ? 'Trois étoiles, cheffe.' : 'Encore un peu de patience…'}</p>}
      </div>
    </div>
  )
}
