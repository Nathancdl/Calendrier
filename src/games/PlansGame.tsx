import { useEffect, useRef, useState } from 'react'
import type { GameProps } from './types'

type Line = { from: 'her' | 'him'; text: string; when?: string }
type Step = {
  /** Ce que Winnie propose comme réponse. */
  answer: Line
  /** Ce qu'elle touche pour refuser (ou, à la fin, pour accepter). */
  reply: string
  /** Sa vraie question, reposée juste avant cette réponse. */
  asked?: Line
}

/*
 * ✏️ Le fil, dans l'ordre. Les bulles avec une date sont vos vrais messages, recopiés tels quels
 * (vérifiés dans la conversation) : ses deux questions, tes deux réponses et son « Ouiiiiii ».
 * Les réponses sans date sont des blagues inventées pour le jeu, tirées de vos messages
 * (le panier, Portland, Counter-Strike, la teuteute). Les boutons pour refuser sont dans son style.
 */
const FIRST: Line = { from: 'her', text: 'Tu fais quoi entre le 21 et le 23 décembre ?', when: '19 octobre' }

const STEPS: Step[] = [
  { answer: { from: 'him', text: 'Ça dépend de Greg ça Bordeaux ou Normandie à priori', when: '19 octobre' }, reply: 'Mauvaise réponse.' },
  { answer: { from: 'him', text: 'Je reste au panier, sous la couette.' }, reply: 'Banane.' },
  { answer: { from: 'him', text: 'Je pars à Portland.' }, reply: 'Zozo…' },
  { answer: { from: 'him', text: 'Je dépanne des potes sur Counter-Strike.' }, reply: 'Non.' },
  { answer: { from: 'him', text: 'J’envoie ma teuteute au Père Noël.' }, reply: 'Toujours pas 🙄' },
  {
    asked: { from: 'her', text: 'Tu fais quoi du 21 au 23 decembre ? 🤭', when: '12 novembre' },
    answer: { from: 'him', text: 'Tu vas rire je serai avec ma femme et sa famille en normandie', when: '12 novembre' },
    reply: 'Ouiiiiii 💕💕💕💕',
  },
]

/** Le temps que Winnie « écrit », en millisecondes. */
const TYPING = 900
/** Le temps de lire la dernière bulle avant le cadeau. */
const END = 1400

/**
 * Tu fais quoi du 21 au 23 décembre ? Sa question, posée deux fois en vrai. Winnie répond à côté ;
 * elle refuse chaque réponse jusqu'à la vraie, qu'elle accepte avec son vrai « Ouiiiiii ».
 */
export function PlansGame({ onWin }: GameProps) {
  const [thread, setThread] = useState<Line[]>([FIRST])
  const [step, setStep] = useState(0)
  /** Winnie est en train d'écrire : les boutons attendent. */
  const [typing, setTyping] = useState(true)
  const [done, setDone] = useState(false)
  const box = useRef<HTMLDivElement>(null)
  const timers = useRef<number[]>([])
  const win = useRef(onWin)

  useEffect(() => {
    win.current = onWin
  })

  useEffect(() => () => timers.current.forEach((timer) => window.clearTimeout(timer)), [])

  const later = (action: () => void, delay: number) => {
    timers.current.push(window.setTimeout(action, delay))
  }

  /** Winnie écrit, puis envoie la réponse de l'étape (après sa question reposée, s'il y en a une). */
  const propose = (index: number) => {
    const next = STEPS[index]
    setTyping(true)
    const delay = next.asked ? TYPING : 0
    if (next.asked) later(() => setThread((list) => [...list, next.asked!]), TYPING * 0.6)
    later(() => {
      setThread((list) => [...list, next.answer])
      setTyping(false)
    }, delay + TYPING)
  }

  // La première réponse arrive toute seule.
  useEffect(() => {
    propose(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Le fil descend tout seul vers la dernière bulle.
  useEffect(() => {
    const element = box.current
    if (element) element.scrollTo({ top: element.scrollHeight, behavior: 'smooth' })
  }, [thread, typing])

  const answer = () => {
    if (typing || done) return
    const current = STEPS[step]
    const last = step === STEPS.length - 1
    setThread((list) => [...list, { from: 'her', text: current.reply, when: last ? '12 novembre' : undefined }])
    if (last) {
      setDone(true)
      later(() => win.current(), END)
      return
    }
    setStep(step + 1)
    propose(step + 1)
  }

  const last = step === STEPS.length - 1
  const hint = done
    ? 'Réponse validée.'
    : typing
      ? 'Winnie écrit…'
      : last
        ? 'Enfin la bonne réponse.'
        : 'Pas la bonne réponse : refuse-la.'

  return (
    <div className="plans" data-step={step} data-done={done}>
      <div ref={box} className="plans__thread" role="log" aria-live="polite">
        {thread.map((line, index) => (
          <div key={index} className="plans__line" data-from={line.from}>
            <p className="story__bubble" data-from={line.from}>
              {line.text}
            </p>
            {line.when && <span className="plans__when">{line.when}</span>}
          </div>
        ))}
        {typing && (
          <p className="story__bubble plans__typing" data-from="him" aria-label="Winnie écrit">
            <span />
            <span />
            <span />
          </p>
        )}
      </div>

      <button
        type="button"
        className="plans__reply"
        data-last={last}
        aria-disabled={typing || done}
        onClick={answer}
      >
        {STEPS[step].reply}
      </button>

      <p className="plans__hint">{hint}</p>
    </div>
  )
}
