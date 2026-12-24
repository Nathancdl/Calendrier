import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useStored } from '../useStored'
import { Cat } from './Bibs'

type Pupil = {
  id: string
  name: string
  question: string
  /** Écritures acceptées, en minuscules, sans accents ni espaces. Elles peuvent être au milieu de la réponse. */
  answers: string[]
  /** Nombre de lettres fausses tolérées (0 quand une faute donnerait un autre mot, comme « d'accord »). */
  typos: number
  hint: string
  /** Ce qui s'écrit au tableau quand c'est juste. */
  praise: string
  sticker: string
  face: ReactNode
}

/** ✏️ Les élèves et leurs questions. */
const PUPILS: Pupil[] = [
  {
    id: 'frank',
    name: 'Frank',
    question: 'Dans quelle région de France arrive la nouvelle course du circuit UTMB, en octobre 2027\u00a0?',
    answers: ['normandie', 'montsaintmichel', 'montstmichel', 'granville'],
    typos: 1,
    hint: 'Indice\u00a0: on y voit le Mont-Saint-Michel.',
    praise: 'La Normandie\u00a0!',
    sticker: '⭐️',
    face: <Hare />,
  },
  {
    id: 'chloe',
    name: 'Chloé',
    question: 'C’est quoi, la mascotte de Chloé et Nathan\u00a0?',
    answers: ['winnie', 'winny', 'winni', 'winie', 'wini', 'winy', 'whinnie', 'vinnie'],
    typos: 0,
    hint: 'Indice\u00a0: un ours qui aime le miel.',
    praise: 'Winnie\u00a0!',
    sticker: '🍯',
    face: <Cat />,
  },
  {
    id: 'alexane',
    name: 'Alexane',
    question: 'Comment on dit «\u00a0radiateur\u00a0» en canadien\u00a0?',
    answers: ['calorifere'],
    typos: 2,
    hint: 'Indice\u00a0: ça commence par «\u00a0calo\u00a0».',
    praise: 'Un calorifère\u00a0!',
    sticker: '🍁',
    face: <Beaver />,
  },
  {
    id: 'martin',
    name: 'Martin',
    question: 'Comment Nathan prononce «\u00a0d’accord\u00a0»\u00a0?',
    answers: ['baccord', 'bacord', 'baccor', 'bacor', 'bakkor', 'bakor', 'baccort', 'bacort'],
    typos: 0,
    hint: 'Indice\u00a0: changez juste la première lettre.',
    praise: 'Baccord. Avec un B.',
    sticker: '💬',
    face: <Moose />,
  },
]

/** Erreurs avant de donner un indice. */
const TRIES_BEFORE_HINT = 2
/** Temps pour lire la bonne réponse au tableau. */
const PRAISE_TIME = 1700
/** Temps pour lire « Sortie scolaire » avant la suite. */
const TRIP_TIME = 2600

const simplify = (text: string) =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z]/g, '')

/** Nombre de lettres à changer pour passer d'un mot à l'autre. */
function distance(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    const next = [i]
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    }
    row = next
  }
  return row[b.length]
}

function isRight(pupil: Pupil, text: string) {
  const whole = simplify(text)
  if (pupil.answers.some((answer) => whole.includes(answer))) return true
  if (!pupil.typos) return false
  return [whole, ...text.split(/\s+/).map(simplify)].some((word) =>
    pupil.answers.some((answer) => distance(word, answer) <= pupil.typos),
  )
}

/** La classe de Caroline : elle va poser une vraie question à chacun, et note la réponse au tableau. */
export function ClassGame({ onWin }: { onWin: () => void }) {
  // Mémorisé : entre deux questions, le téléphone peut se verrouiller ou recharger la page.
  const [done, setDone] = useStored<string[]>('classe', [])
  const [selected, setSelected] = useState<string | null>(null)
  const [answer, setAnswer] = useState('')
  const [errors, setErrors] = useState<Record<string, number>>({})
  const [wrong, setWrong] = useState(false)
  const [praising, setPraising] = useState<Pupil | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const complete = PUPILS.every((pupil) => done.includes(pupil.id))
  const pupil = PUPILS.find((candidate) => candidate.id === selected)
  const trip = complete && !praising

  useEffect(() => {
    if (!praising) return
    const timer = window.setTimeout(() => setPraising(null), PRAISE_TIME)
    return () => window.clearTimeout(timer)
  }, [praising])

  useEffect(() => {
    if (!trip) return
    const timer = window.setTimeout(onWin, TRIP_TIME)
    return () => window.clearTimeout(timer)
  }, [trip, onWin])

  const select = (id: string) => {
    if (praising || done.includes(id)) return
    setSelected(id)
    setAnswer('')
    setWrong(false)
  }

  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (!pupil || !answer.trim()) return
    if (isRight(pupil, answer)) {
      inputRef.current?.blur()
      setDone([...done, pupil.id])
      setPraising(pupil)
      setSelected(null)
      setAnswer('')
      setWrong(false)
      return
    }
    setErrors({ ...errors, [pupil.id]: (errors[pupil.id] ?? 0) + 1 })
    setWrong(true)
  }

  return (
    <div className="class">
      <div className="class__board" aria-live="polite">
        {trip ? (
          <div className="class__trip">
            <span className="class__bell" aria-hidden="true">
              🔔
            </span>
            <p className="class__chalk">Sortie scolaire&nbsp;!</p>
            <p className="class__small">Destination&nbsp;: le théâtre.</p>
          </div>
        ) : praising ? (
          <p className="class__chalk" key={praising.id}>
            {praising.praise}
          </p>
        ) : pupil ? (
          <form className="class__form" onSubmit={submit} key={pupil.id}>
            <p className="class__small">Question pour {pupil.name}</p>
            <p className="class__question">{pupil.question}</p>
            <div className="class__row">
              <input
                ref={inputRef}
                className="class__input"
                value={answer}
                onChange={(event) => {
                  setAnswer(event.target.value)
                  setWrong(false)
                }}
                placeholder="Sa réponse"
                aria-label={`La réponse de ${pupil.name}`}
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
              />
              <button type="submit" className="class__submit">
                Valider
              </button>
            </div>
            <p className="class__feedback" data-wrong={wrong}>
              {(errors[pupil.id] ?? 0) >= TRIES_BEFORE_HINT
                ? pupil.hint
                : wrong
                  ? 'Pas tout à fait. Retournez lui demander.'
                  : `Allez demander à ${pupil.name}.`}
            </p>
          </form>
        ) : (
          <p className="class__chalk">{done.length ? 'À qui le tour\u00a0?' : 'Touchez un élève.'}</p>
        )}
      </div>

      <div className="class__desks">
        {PUPILS.map(({ id, name, face, sticker }) => {
          const answered = done.includes(id)
          return (
            <button
              key={id}
              type="button"
              className="class__pupil"
              data-active={selected === id}
              data-done={answered}
              aria-label={answered ? `${name}, a répondu` : `Interroger ${name}`}
              onClick={() => select(id)}
            >
              <span className="class__face">{face}</span>
              <span className="class__desk">{name}</span>
              {answered && (
                <span className="class__sticker" aria-hidden="true">
                  {sticker}
                </span>
              )}
            </button>
          )
        })}
      </div>
      <p className="game__count">
        {done.length} / {PUPILS.length} gommettes
      </p>
    </div>
  )
}

const INK = '#2b1a22'

function Eyes({ y }: { y: number }) {
  return (
    <g fill={INK}>
      <ellipse cx="23.5" cy={y} rx="3" ry="3.6" />
      <ellipse cx="40.5" cy={y} rx="3" ry="3.6" />
      <circle cx="24.5" cy={y - 1.3} r="1" fill="#fff" />
      <circle cx="41.5" cy={y - 1.3} r="1" fill="#fff" />
    </g>
  )
}

/** Frank, en lièvre avec son bandeau de coureur. */
function Hare() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="23" cy="13" rx="5.6" ry="13" fill="#b9a48c" transform="rotate(-8 23 13)" />
      <ellipse cx="41" cy="13" rx="5.6" ry="13" fill="#b9a48c" transform="rotate(8 41 13)" />
      <ellipse cx="23" cy="13" rx="2.6" ry="9" fill="#efb8ad" transform="rotate(-8 23 13)" />
      <ellipse cx="41" cy="13" rx="2.6" ry="9" fill="#efb8ad" transform="rotate(8 41 13)" />
      <ellipse cx="32" cy="41" rx="22" ry="20" fill="#cbb79f" />
      <path d="M12 33q20-10 40 0l-1.6-5.6q-18.4-9-36.8 0Z" fill="#96303a" />
      <ellipse cx="32" cy="50" rx="10" ry="7" fill="#f3e8d6" />
      <Eyes y={39.5} />
      <path d="M29.5 46h5l-2.5 2.8Z" fill="#d9827c" />
      <path d="M27.5 51q2.3 2.6 4.5 0q2.2 2.6 4.5 0" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

/** Alexane, en castor. */
function Beaver() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="14" cy="21" r="6.5" fill="#8a5a36" />
      <circle cx="50" cy="21" r="6.5" fill="#8a5a36" />
      <circle cx="14" cy="21" r="3" fill="#c9966b" />
      <circle cx="50" cy="21" r="3" fill="#c9966b" />
      <ellipse cx="32" cy="38" rx="24" ry="22" fill="#a56e43" />
      <ellipse cx="32" cy="46" rx="13" ry="9" fill="#e3bd92" />
      <Eyes y={34} />
      <ellipse cx="32" cy="41" rx="4.2" ry="3" fill={INK} />
      <path d="M28 49h8v6.5a1.5 1.5 0 0 1-1.5 1.5h-5a1.5 1.5 0 0 1-1.5-1.5Z" fill="#fffaf0" stroke="#cdb089" strokeWidth="0.8" />
      <path d="M32 49v8" stroke="#cdb089" strokeWidth="1" />
      <path d="M24.5 47q7.5 4 15 0" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}

/** Martin, en orignal. */
function Moose() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <g fill="#d9b27a" stroke="#b98d50" strokeWidth="1" strokeLinejoin="round">
        <path d="M23 21Q8 22 3 7q5 3 7 5q-1-5 0-9q4 4 5 9q1-4 4-6q1 8 6 11Z" />
        <path d="M41 21Q56 22 61 7q-5 3-7 5q1-5 0-9q-4 4-5 9q-1-4-4-6q-1 8-6 11Z" />
      </g>
      <ellipse cx="32" cy="35" rx="18.5" ry="18" fill="#7d5335" />
      <ellipse cx="32" cy="49" rx="15.5" ry="12" fill="#a87a55" />
      <Eyes y={32} />
      <ellipse cx="26.5" cy="46" rx="2" ry="2.6" fill={INK} />
      <ellipse cx="37.5" cy="46" rx="2" ry="2.6" fill={INK} />
      <path d="M25.5 53.5q6.5 4.5 13 0" fill="none" stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  )
}
