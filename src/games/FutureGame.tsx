import { useEffect, useRef, useState } from 'react'
import type { GameProps } from './types'

type Line = { by: 'her' | 'him'; text: string; when: string }
type Option = {
  emoji: string
  label: string
  reply: Line
  /** La version de ce choix si elle a choisi de vivre au Canada (Bauer, c'est un peu loin). */
  abroad?: Omit<Option, 'abroad'>
}
type Round = { question: string; options: Option[] }

/*
 * ✏️ « Dans 12 ans on sera ou zouzou », sa question du 27 octobre. Elle choisit, et Winnie répond
 * avec un de vos vrais messages (recopiés tels quels, vérifiés dans la conversation).
 */
const QUESTION: Line = { by: 'her', text: 'Dans 12 ans on sera ou zouzou', when: '27 octobre' }
const ANSWER: Line = {
  by: 'him',
  text: 'On serra en famille a vendre du savon au canada, on mettra les mioches a la vente ça convertis plus',
  when: '27 octobre',
}

const ROUNDS: Round[] = [
  {
    question: 'On habite où ?',
    options: [
      { emoji: '🍁', label: 'Au Canada', reply: { by: 'her', text: 'On gagnerait mieux notre vie au Canada c’est tout ce que je peux te dire mdr', when: '30 septembre' } },
      { emoji: '🎪', label: 'À la Villette', reply: { by: 'her', text: 'Mais pq on va pas vivre à la Villette finalement ?', when: '21 octobre' } },
      { emoji: '🧺', label: 'Toujours au panier', reply: { by: 'her', text: 'Ça sent toi zazou dans le panier', when: '2 novembre' } },
    ],
  },
  {
    question: 'Le dimanche matin ?',
    options: [
      { emoji: '🥕', label: 'Au marché', reply: { by: 'her', text: 'Mdrrr je te quitte sous khapta je te retrouve 12 ans plus tard au marché avec ton panier quoi', when: '3 octobre' } },
      {
        emoji: '⚽',
        label: 'À Bauer',
        reply: { by: 'her', text: 'C’est vrai mais en réalité jsuis ultra fan du redstar je connais toute l’histoire du club', when: '5 octobre' },
        abroad: {
          emoji: '📺',
          label: 'Le Red Star en streaming',
          reply: { by: 'her', text: 'C’est vrai mais en réalité jsuis ultra fan du redstar je connais toute l’histoire du club', when: '5 octobre' },
        },
      },
      { emoji: '🛏️', label: 'Grasse mat', reply: { by: 'him', text: 'On pourra taper grasse mat !', when: '5 novembre' } },
    ],
  },
  {
    question: 'Et les mioches ?',
    options: [
      { emoji: '⚽', label: 'Au foot à un an et demi', reply: { by: 'him', text: 'Ça m’ira très bien faudra pas s’étonner si ils font du foot à 1,5 ans pour qu’ils jouent au barça à 12 ans et après on aura la vie qu’on mérite', when: '21 octobre' } },
      { emoji: '🦁', label: 'Roi Lion et Pat’Patrouille', reply: { by: 'him', text: 'Ça sera mon petit secret avec eux derrière maman ça, Roi Lion avec toi et pat patrouille avec moi 🤭', when: '21 octobre' } },
      { emoji: '🤸', label: 'Au baby trampoline', reply: { by: 'her', text: 'Bah les clubs de bébés quoi, baby gym, baby nageur tout ça mdr bah y’a baby trampoline mdr hilarant', when: '30 septembre' } },
    ],
  },
  {
    question: 'Et Winnie, il fait quoi ?',
    options: [
      { emoji: '🧼', label: 'Il vend du savon', reply: { by: 'her', text: 'Tu vends grave du savon 🤣', when: '20 octobre' } },
      { emoji: '🏆', label: 'Il réussit tout', reply: { by: 'him', text: 'Je réussis tout ce que j’entreprends anyway', when: '27 octobre' } },
      { emoji: '🍼', label: 'C’est un bébé de 41 ans', reply: { by: 'her', text: 'Un bébé de 29 ans finalement', when: '13 octobre' } },
    ],
  },
]

/** Le premier choix : où on habite. Les choix suivants s'y adaptent. */
const CANADA = 0

/** Les choix d'une question, adaptés à ce qu'elle a déjà choisi. */
const optionsOf = (round: number, picks: number[]): Option[] =>
  ROUNDS[round].options.map((option) => (picks[0] === CANADA && option.abroad ? option.abroad : option))

function Bubble({ line }: { line: Line }) {
  return (
    <p className="finale__quote future__bubble" data-by={line.by}>
      {line.text}
      <span className="finale__when">
        {line.by === 'her' ? 'Toi' : 'Moi'}, le {line.when}
      </span>
    </p>
  )
}

/** Dans 12 ans on sera où : elle compose notre vie en 2038, puis découvre ce que Winnie avait répondu. */
export function FutureGame({ onWin }: GameProps) {
  const [round, setRound] = useState(0)
  /** Pour chaque question, l'option choisie. */
  const [picks, setPicks] = useState<number[]>([])
  const finished = round >= ROUNDS.length
  const current = ROUNDS[round]
  const options = finished ? [] : optionsOf(round, picks)
  const picked = picks[round]
  const nextRef = useRef<HTMLButtonElement>(null)

  // Après un choix, on amène la réponse et le bouton « Suivant » à l'écran (utile sur les petits écrans).
  useEffect(() => {
    if (picked === undefined) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    nextRef.current?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' })
  }, [round, picked])

  if (finished) {
    return (
      <div className="future">
        <div className="future__card">
          <p className="future__year">2038</p>
          <ul className="future__summary">
            {ROUNDS.map((item, index) => {
              const option = optionsOf(index, picks)[picks[index]]
              return (
                <li key={item.question}>
                  <span aria-hidden="true">{option.emoji}</span> {option.label}
                </li>
              )
            })}
          </ul>
        </div>
        <p className="future__lead">Ce que Winnie t’avait répondu&nbsp;:</p>
        <Bubble line={ANSWER} />
        <button type="button" className="button" onClick={onWin}>
          C’est signé
        </button>
      </div>
    )
  }

  return (
    <div className="future">
      {round === 0 && <Bubble line={QUESTION} />}
      <p className="future__count">
        En 2038 · {round + 1} / {ROUNDS.length}
      </p>
      <h3 className="future__question">{current.question}</h3>
      <div className="future__options">
        {options.map((option, index) => (
          <button
            key={option.label}
            type="button"
            className="future__option"
            data-picked={picked === index}
            aria-pressed={picked === index}
            onClick={() =>
              setPicks((list) => {
                const next = [...list]
                next[round] = index
                return next
              })
            }
          >
            <span className="future__emoji" aria-hidden="true">
              {option.emoji}
            </span>
            {option.label}
          </button>
        ))}
      </div>
      <div className="future__reply" aria-live="polite">
        {picked !== undefined && <Bubble key={`${round}-${picked}`} line={options[picked].reply} />}
      </div>
      {picked !== undefined && (
        <button ref={nextRef} type="button" className="button" onClick={() => setRound((value) => value + 1)}>
          {round === ROUNDS.length - 1 ? 'Voir 2038' : 'Suivant'}
        </button>
      )}
    </div>
  )
}
