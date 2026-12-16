import { useCallback, useEffect, useState, type ComponentType } from 'react'
import { GardenGame } from './GardenGame'
import { HoustonGame } from './HoustonGame'
import { SoupGame } from './SoupGame'
import { TreeGame } from './TreeGame'
import type { GameProps } from './types'

type Line = { by: 'her' | 'him'; text: string; when: string }
type Trial = {
  title: string
  /** Vos vrais messages, recopiés tels quels (vérifiés dans la conversation). */
  quotes: Line[]
  Game: ComponentType<{ onWin: () => void }>
  /** ✏️ L'indice gagné : rien ne doit dire « voyage » ni nommer un pays. */
  clue: { emoji: string; text: string }
}

/** Les trois épreuves, après le récap du sapin. Chacune rapporte un indice très obscur pour la porte 25. */
const TRIALS: Trial[] = [
  {
    title: 'Houston, tour de contrôle',
    quotes: [
      { by: 'him', text: 'Houston tour de contrôle vous me recevez ? « Terminé »', when: '4 novembre' },
      { by: 'her', text: 'Tu bosses à la Nasa ? J’avais pas compris bibs', when: '4 novembre' },
    ],
    Game: HoustonGame,
    clue: { emoji: '⚜️', text: 'Le lys est rouge.' },
  },
  {
    title: 'Le potager de Winnie',
    quotes: [
      { by: 'her', text: 'Ptdrrrr et tu faisais mourrir les fleurs dans le potager aussi à tous les coups', when: '15 octobre' },
    ],
    Game: GardenGame,
    clue: { emoji: '🌷', text: 'Fleurir.' },
  },
  {
    title: 'Les soupes de Warhol',
    quotes: [
      { by: 'her', text: 'Mais t’as pas la ref des tableaux d’Andy Warhol avec les Campbell’s can la ?', when: '12 octobre' },
    ],
    Game: SoupGame,
    clue: { emoji: '🖼️', text: 'Les tableaux ont cinq cents ans de plus.' },
  },
]

/** Le suspense de la fin : deux lignes l'une après l'autre, puis la carte se referme d'elle-même. */
const SUSPENSE = ['Oulalala…', 'Mais qu’est-ce qui se passe ?']
const LINE_DELAY = 1300

type Step = { kind: 'tree' } | { kind: 'trial'; index: number; won: boolean } | { kind: 'clues' } | { kind: 'suspense' }

/**
 * Le jeu du 24 : le récap du mois sur le sapin, trois épreuves qui rapportent chacune un indice,
 * les indices réunis, puis un moment de suspense. Ensuite la carte se ferme toute seule
 * et la porte 24 se transforme en porte 25 (voir App.tsx).
 */
export function FinaleGame({ onWin }: GameProps) {
  const [step, setStep] = useState<Step>({ kind: 'tree' })
  const [lines, setLines] = useState(0)
  const toFirstTrial = useCallback(() => setStep({ kind: 'trial', index: 0, won: false }), [])
  const trialWon = useCallback(
    () => setStep((current) => (current.kind === 'trial' ? { ...current, won: true } : current)),
    [],
  )

  useEffect(() => {
    if (step.kind !== 'suspense') return
    if (lines >= SUSPENSE.length) {
      const done = window.setTimeout(onWin, LINE_DELAY)
      return () => window.clearTimeout(done)
    }
    const next = window.setTimeout(() => setLines((value) => value + 1), lines === 0 ? 300 : LINE_DELAY)
    return () => window.clearTimeout(next)
  }, [step.kind, lines, onWin])

  if (step.kind === 'tree' || step.kind === 'suspense') {
    return (
      <div className="finale" data-step={step.kind}>
        <TreeGame onWin={toFirstTrial} done={step.kind === 'suspense'} />
        {step.kind === 'suspense' && (
          <div className="finale__suspense" aria-live="polite">
            {SUSPENSE.slice(0, lines).map((line) => (
              <p key={line} className="finale__line">
                {line}
              </p>
            ))}
          </div>
        )}
      </div>
    )
  }

  if (step.kind === 'clues') {
    return (
      <div className="finale" data-step="clues">
        <h3 className="finale__title">Pour demain…</h3>
        <ul className="finale__clues">
          {TRIALS.map((trial) => (
            <li key={trial.title} className="finale__clue">
              <span className="finale__clue-emoji" aria-hidden="true">
                {trial.clue.emoji}
              </span>
              {trial.clue.text}
            </li>
          ))}
        </ul>
        <button type="button" className="button" onClick={() => setStep({ kind: 'suspense' })}>
          Et maintenant&nbsp;?
        </button>
      </div>
    )
  }

  const trial = TRIALS[step.index]
  const last = step.index === TRIALS.length - 1
  return (
    <div className="finale" data-step="trial">
      <p className="finale__count">
        Épreuve {step.index + 1} sur {TRIALS.length}
      </p>
      <h3 className="finale__title">{trial.title}</h3>
      <div className="finale__quotes">
        {trial.quotes.map((quote) => (
          <p key={quote.text} className="finale__quote" data-by={quote.by}>
            {quote.text}
            <span className="finale__when">
              {quote.by === 'her' ? 'Toi' : 'Moi'}, le {quote.when}
            </span>
          </p>
        ))}
      </div>
      {step.won ? (
        <div className="finale__won">
          <p className="finale__clue finale__clue--won">
            <span className="finale__clue-emoji" aria-hidden="true">
              {trial.clue.emoji}
            </span>
            {trial.clue.text}
          </p>
          <button
            type="button"
            className="button"
            onClick={() => setStep(last ? { kind: 'clues' } : { kind: 'trial', index: step.index + 1, won: false })}
          >
            {last ? 'Voir mes indices' : 'Épreuve suivante'}
          </button>
        </div>
      ) : (
        <trial.Game key={step.index} onWin={trialWon} />
      )}
    </div>
  )
}
