import { useEffect, useRef, useState, type FormEvent } from 'react'
import { YEAR } from '../config'
import type { GameProps } from './types'

type Dish = {
  name: string
  /** Petite remarque affichée si elle choisit ce plat. */
  quip?: string
}

type Course = { label: string; prompt: string; dishes: Dish[] }

/*
 * ✏️ La carte : trois propositions par rubrique (elle peut aussi écrire autre chose).
 * PROVISOIRE : remplace les noms par ce que tu sais vraiment cuisiner.
 */
const COURSES: Course[] = [
  {
    label: 'Entrée',
    prompt: 'Pour commencer ?',
    dishes: [{ name: 'Velouté de panais' }, { name: 'Soupe miso' }, { name: 'Burrata, huile d’olive' }],
  },
  {
    label: 'Plat',
    prompt: 'Et ensuite ?',
    dishes: [
      { name: 'Pâtes aux champignons' },
      { name: 'Riz et fondue de poireaux' },
      { name: 'Pâtes au ketchup', quip: 'Carton jaune. Mais c’est toi qui choisis.' },
    ],
  },
  {
    label: 'Dessert',
    prompt: 'Et pour finir ?',
    dishes: [{ name: 'Mousse au chocolat' }, { name: 'Crêpes' }, { name: 'Les orangettes, s’il en reste' }],
  },
]

/** Longueur maximale d'un « autre choix ». */
const MAX_LENGTH = 60

/* Sa commande est gardée sur son appareil, pour la retrouver en rouvrant la porte. */
const ORDER_KEY = `calendrier-avent-${YEAR}-menu`

function readOrder(): string[] | null {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(ORDER_KEY) ?? 'null')
    const valid =
      Array.isArray(stored) && stored.length === COURSES.length && stored.every((dish) => typeof dish === 'string' && dish)
    return valid ? (stored as string[]) : null
  } catch {
    return null
  }
}

function saveOrder(order: string[]) {
  try {
    localStorage.setItem(ORDER_KEY, JSON.stringify(order))
  } catch {
    // Stockage indisponible : la commande reste affichée tant que la carte est ouverte.
  }
}

/** Le texte qu'elle envoie : c'est ce que tu reçois pour faire les courses. */
const messageOf = (order: string[]) =>
  ['Ma commande pour le dîner du chef Winnie 🍝', ...COURSES.map((course, index) => `${course.label} : ${order[index]}`)].join(
    '\n',
  )

type Sent = 'no' | 'shared' | 'copied' | 'failed'

const STATUS: Record<Sent, string> = {
  no: 'Envoie-la-moi, que je fasse les courses.',
  shared: 'Commande partie. Je file faire les courses.',
  copied: 'Commande copiée : colle-la dans notre conversation.',
  failed: 'Envoie-moi une capture d’écran de ta commande.',
}

/**
 * « Tu choisis le menu, je cuisine » : elle compose son dîner, une rubrique après l'autre, parmi trois
 * propositions ou avec un choix libre. À la fin, un ticket de commande qu'elle envoie par message
 * (partage du téléphone, ou copie du texte à défaut). En relecture, le ticket s'affiche directement.
 */
export function MenuGame({ replay = false, onWin }: GameProps) {
  const [picks, setPicks] = useState<string[]>(() => (replay ? (readOrder() ?? []) : []))
  /** La rubrique en cours ; au-delà de la dernière, c'est le ticket. */
  const [step, setStep] = useState(() => (replay && readOrder() ? COURSES.length : 0))
  const [chosen, setChosen] = useState<string | null>(null)
  const [quip, setQuip] = useState('')
  /** Le champ « autre choix » est ouvert. */
  const [other, setOther] = useState(false)
  const [text, setText] = useState('')
  const [sent, setSent] = useState<Sent>('no')
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const choose = (name: string, remark = '') => {
    if (chosen !== null) return
    const next = [...picks.slice(0, step), name]
    setPicks(next)
    setChosen(name)
    setQuip(remark)
    // Le temps de voir son choix (et de lire la remarque, s'il y en a une), puis on passe à la suite.
    timer.current = window.setTimeout(
      () => {
        if (next.length >= COURSES.length) saveOrder(next)
        setChosen(null)
        setQuip('')
        setOther(false)
        setText('')
        setStep(step + 1)
      },
      remark ? 1600 : 550,
    )
  }

  const submitOther = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const wish = text.trim().replace(/\s+/g, ' ')
    if (wish) choose(wish)
  }

  const restart = () => {
    setPicks([])
    setSent('no')
    setStep(0)
  }

  const send = async () => {
    const message = messageOf(picks)
    try {
      if (typeof navigator.share === 'function') {
        await navigator.share({ text: message })
        setSent('shared')
        return
      }
    } catch (error) {
      // Elle a refermé le partage sans envoyer : on ne change rien.
      if (error instanceof DOMException && error.name === 'AbortError') return
    }
    try {
      await navigator.clipboard.writeText(message)
      setSent('copied')
    } catch {
      setSent('failed')
    }
  }

  if (step >= COURSES.length) {
    return (
      <div className="menu">
        <div className="menu__ticket">
          <p className="menu__head">Commande n° 11</p>
          <p className="menu__sub">Table des bibs · chef Winnie</p>
          <dl className="menu__lines">
            {COURSES.map((course, index) => (
              <div key={course.label}>
                <dt>{course.label}</dt>
                <dd>{picks[index]}</dd>
              </div>
            ))}
          </dl>
          <p className="menu__sub">Vaisselle comprise</p>
        </div>

        <p className="menu__status" key={sent} data-sent={sent !== 'no'} aria-live="polite">
          {STATUS[sent]}
        </p>

        <div className="menu__actions">
          <button type="button" className={sent === 'no' ? 'button' : 'button button--outline'} onClick={send}>
            {sent === 'no' ? 'Envoyer ma commande à Winnie' : 'Renvoyer ma commande'}
          </button>
          {!replay && (
            <button type="button" className={sent === 'no' ? 'button button--outline' : 'button'} onClick={onWin}>
              Voir mon cadeau
            </button>
          )}
          <button type="button" className="menu__change" onClick={restart}>
            Changer ma commande
          </button>
        </div>
      </div>
    )
  }

  const course = COURSES[step]

  return (
    <div className="choice" data-variant="menu">
      <div className="choice__card" key={step}>
        <span className="choice__count">
          {step + 1} / {COURSES.length}
        </span>
        <p className="menu__course">{course.label}</p>
        <p className="choice__prompt">{course.prompt}</p>
      </div>

      <div className="choice__options">
        {course.dishes.map((dish) => (
          <button
            key={dish.name}
            type="button"
            className="choice__option"
            data-state={chosen === dish.name ? 'right' : 'idle'}
            aria-disabled={chosen !== null}
            onClick={() => choose(dish.name, dish.quip)}
          >
            {dish.name}
          </button>
        ))}

        {other ? (
          <form className="menu__other" onSubmit={submitOther}>
            <input
              className="menu__input"
              type="text"
              value={text}
              maxLength={MAX_LENGTH}
              placeholder="Ce qui te fait envie"
              aria-label={`Autre choix pour : ${course.label.toLowerCase()}`}
              enterKeyHint="done"
              autoComplete="off"
              autoFocus
              onChange={(event) => setText(event.target.value)}
            />
            <button type="submit" className="menu__ok" disabled={!text.trim() || chosen !== null}>
              OK
            </button>
          </form>
        ) : (
          <button
            type="button"
            className="choice__option menu__other-toggle"
            aria-disabled={chosen !== null}
            onClick={() => chosen === null && setOther(true)}
          >
            Autre choix…
          </button>
        )}
      </div>

      <p className="choice__reply" data-right="true" aria-live="polite">
        {quip}
      </p>
    </div>
  )
}
