import { useEffect, useRef, useState } from 'react'
import type { GameProps } from './types'

type Option = { label: string; right?: boolean; reply: string }
type Round = { prompt: string; options: Option[] }

/** Temps laissé pour lire la réponse avant de passer à la carte suivante, en millisecondes. */
const ADVANCE = 2100

/* ---------- Red flag ou green flag ---------- */

const MISS = 'Raté. Réessaie, tu connais la réponse.'

/** Une carte à classer. La réplique s'affiche quand la bonne réponse est trouvée. */
const flag = (prompt: string, answer: 'red' | 'green' | 'both', reply: string): Round => ({
  prompt,
  options: [
    { label: '🚩 Red flag', right: answer !== 'green', reply: answer !== 'green' ? reply : MISS },
    { label: '💚 Green flag', right: answer !== 'red', reply: answer !== 'red' ? reply : MISS },
  ],
})

/*
 * ✏️ Les cartes, dans l'ordre. Les répliques entre guillemets sont vos vrais messages (vérifiés dans la conversation).
 * Chez vous, « de droite » veut dire red flag et « de gauche » green flag.
 */
const FLAGS: Round[] = [
  flag('Un mec en soquettes', 'red', '« Il avait des soquettes, j’ai mis fin à l’entretien. »'),
  flag('Aller au marché le dimanche', 'green', '« C’est tellement sexy que t’ailles au marché. »'),
  flag('Être agréable le matin', 'green', '« T’as un greenflag de fou. »'),
  flag('Arriver en retard', 'red', '« C’est hyper de droite. »'),
  flag('Des chaussures bateau', 'red', '« Tellement de droite. »'),
  flag('Prendre un petit-déjeuner le matin', 'green', '« Je trouve ça green flag que tu dejeune le matin aussi. »'),
  flag('Du ketchup dans les pâtes', 'red', 'Carton jaune. Même si c’est ta madeleine de Proust.'),
  flag('Un mec qui mange comme un adulte', 'green', '« God bless. »'),
  // Red flag à la demande de Nathan : elle, elle a le maillot du Real.
  flag('Être pour le Barça', 'red', '« J’ai un maillot du Real sympa. »'),
  flag('Être fan du Red Star', 'green', '« Kiffer un club de Ligue 2, qui plus est du 93, c’est grave de gauche. »'),
  flag('Ne pas faire pipi sous la douche', 'red', '« C’est grave de droite. »'),
  flag('Une soquette à un pied, une chaussette haute à l’autre', 'red', '« Jsuis terrifiée. Très très redflag. »'),
  flag('Retenir tout ce que tu dis', 'green', '« Tu retiens tout ce que je dis. »'),
  flag(
    'Boire son café de la semaine dans les tasses du week-end',
    'red',
    '« Je capte que t’as fait le café dans les bonnes tasses, trop mims. »',
  ),
  flag('Toi', 'both', 'Ton green flag, c’est d’être un peu red flag.'),
]

/* ---------- Qui l'a dit ? ---------- */

/** Une de vos répliques : elle retrouve qui l'a écrite. La date s'affiche avec la bonne réponse. */
const said = (line: string, by: 'her' | 'him', when: string): Round => ({
  prompt: `«\u00a0${line}\u00a0»`,
  options: [
    { label: '🐱 Moi', right: by === 'her', reply: by === 'her' ? `C’est toi, le ${when}.` : MISS },
    { label: '🐻 Winnie', right: by === 'him', reply: by === 'him' ? `C’est moi, le ${when}.` : MISS },
  ],
})

/*
 * ✏️ Les répliques, dans l'ordre : vos vrais messages, recopiés tels quels (fautes de frappe comprises),
 * avec qui les a écrits ('her' = elle, 'him' = toi) et leur date.
 */
const WHO: Round[] = [
  said('Et c’est ok d’ailleurs', 'him', '6 octobre'),
  said('Du coup mon green flag c’est que jsuis redflag ?', 'her', '11 octobre'),
  said('J’ai dis mon chat c’était too much', 'him', '5 octobre'),
  said('Un petit Champomy et au dodo', 'her', '16 octobre'),
  said('Le comique de repetition c’est pour l’elite 🤣', 'her', '19 octobre'),
  said('Au moins je t’ai donné un green flag ce qui n’est pas ton cas 😂', 'him', '12 octobre'),
  // Attribuée à elle à la demande de Nathan (15 décembre) : ne pas la « corriger ».
  said('D’ailleurs tu es en 3eme ou en seconde ?', 'her', '21 octobre'),
  said('(C’etait mims mais j’ai oublié de le signaler)', 'her', '13 octobre'),
  said('On avance sur l’autobahn du kiff', 'him', '23 octobre'),
  said('Respire on se connait depuis qu’on a 15 ans all good', 'her', '1er octobre'),
  // Attribuée à toi à la demande de Nathan (15 décembre) : ne pas la « corriger ».
  said('Est-ce que c’est grave si je te dis que je t’aime ? ❤️', 'him', '26 octobre'),
  said('Baby la playlist est grave okay la y’a que 3 sons boum boum', 'him', '2 novembre'),
  said('On se voit dans 12 ans mon amour', 'her', '27 octobre'),
  said('Bibs on arrete de manger les cremes au lait et à l’amande', 'her', '17 novembre'),
  said('Bah il était super bon ce gel douche …', 'him', '17 novembre'),
  said('J’ai un passe droit avec le père Noel, on s’est arrangé autour d’un verre de lait', 'him', '18 novembre'),
  said('Ça va me manquer zazou mais moins que toi', 'her', '18 novembre'),
  said('Du moment que je suis avec toi c’est tout ce qui m’importe', 'him', '27 octobre'),
  said('Ippudo ça tue aussi', 'her', '30 septembre'),
]

/* ---------- Le quiz sur vous deux ---------- */

const QUIZ: Round[] = [
  {
    prompt: 'Ton tout premier message, le 25 septembre 2012 ?',
    options: [
      { label: '« Salut, ça va ? »', reply: 'Trop classique pour toi.' },
      { label: '« T’es en 3e ou en 2nde ? »', right: true, reply: 'J’ai craqué direct.' },
      { label: '« C’est qui ? »', reply: 'Non, ça c’est ma réplique.' },
    ],
  },
  {
    prompt: 'Qui a dit « mon chat » en premier ?',
    options: [
      { label: 'Winnie', right: true, reply: '« Ça ira pour cette fois », tu m’avais répondu.' },
      { label: 'Moi', reply: 'Non non, c’est moi qui ai craqué le premier.' },
      { label: 'C’est venu tout seul', reply: 'Presque : c’est venu tout seul, mais de moi.' },
    ],
  },
  {
    prompt: 'Qu’as-tu envoyé au Père Noël pour m’avoir ?',
    options: [
      { label: 'Ma vache', reply: '« J’ai jamais envoyé ma vache au Père Noël. »' },
      { label: 'Une lettre', reply: 'Tu avais mieux à envoyer.' },
      { label: 'Ma teuteute', right: true, reply: '« J’ai envoyé ma teuteute et j’ai eu toi. »' },
    ],
  },
  {
    prompt: 'Depuis le 18 novembre, je m’appelle…',
    options: [
      { label: 'Banane', reply: 'Ça, c’est quand je fais n’importe quoi.' },
      { label: 'Winnie', right: true, reply: 'Hihihi, c’est Winnie.' },
      { label: 'Adibou', reply: 'Seulement quand je joue.' },
    ],
  },
  {
    prompt: 'Le panier, c’est quoi ?',
    options: [
      { label: 'Chez toi, bien au chaud', right: true, reply: '« Dans ton panier tout chaud. »' },
      { label: 'Mon panier du marché', reply: 'Celui-là, il est rempli de panais.' },
      { label: 'Un panier de basket', reply: 'On est plutôt hand et foot, ici.' },
    ],
  },
]

type ChoiceProps = { rounds: Round[]; variant: 'flags' | 'quiz' | 'who'; onWin: () => void }

/** Une série de cartes à choix : une mauvaise réponse se retente, la bonne fait passer à la suivante. */
function ChoiceGame({ rounds, variant, onWin }: ChoiceProps) {
  const [index, setIndex] = useState(0)
  /** Les mauvaises réponses déjà tentées sur la carte en cours. */
  const [tried, setTried] = useState<number[]>([])
  const [solved, setSolved] = useState<number | null>(null)
  const [reply, setReply] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const round = rounds[index]

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const pick = (choice: number) => {
    if (solved !== null || tried.includes(choice)) return
    const option = round.options[choice]
    setReply(option.reply)
    if (!option.right) {
      setTried((list) => [...list, choice])
      return
    }
    setSolved(choice)
    timer.current = window.setTimeout(() => {
      if (index + 1 >= rounds.length) {
        onWin()
        return
      }
      setIndex(index + 1)
      setTried([])
      setSolved(null)
      setReply('')
    }, ADVANCE)
  }

  return (
    <div className="choice" data-variant={variant}>
      <div className="choice__card" key={index}>
        <span className="choice__count">
          {index + 1} / {rounds.length}
        </span>
        <p className="choice__prompt">{round.prompt}</p>
      </div>

      <div className="choice__options">
        {round.options.map((option, choice) => {
          const state = solved === choice ? 'right' : tried.includes(choice) ? 'wrong' : 'idle'
          return (
            <button
              key={`${index}-${choice}`}
              type="button"
              className="choice__option"
              data-kind={variant === 'flags' ? (choice === 0 ? 'red' : 'green') : undefined}
              data-state={state}
              aria-disabled={state === 'wrong' || solved !== null}
              onClick={() => pick(choice)}
            >
              {option.label}
            </button>
          )
        })}
      </div>

      <p className="choice__reply" data-right={solved !== null} aria-live="polite">
        {reply}
      </p>
    </div>
  )
}

/** Des situations à classer en red flag ou green flag, avec vos vraies répliques. */
export function FlagsGame({ onWin }: GameProps) {
  return <ChoiceGame rounds={FLAGS} variant="flags" onWin={onWin} />
}

/** Vos répliques, une par une : elle dit si c'est elle ou toi qui l'a écrite. */
export function WhoGame({ onWin }: GameProps) {
  return <ChoiceGame rounds={WHO} variant="who" onWin={onWin} />
}

/** Cinq questions sur votre histoire. */
export function QuizGame({ onWin }: GameProps) {
  return <ChoiceGame rounds={QUIZ} variant="quiz" onWin={onWin} />
}
