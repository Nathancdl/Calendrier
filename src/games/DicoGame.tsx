import { useEffect, useRef, useState } from 'react'
import type { GameProps } from './types'

type Entry = {
  /** Le mot à deviner, en majuscules et sans accent. */
  word: string
  /** Sa nature, comme dans un dictionnaire. */
  kind: string
  /** Sa définition : c'est l'indice. */
  clue: string
}

/*
 * ✏️ Les mots de votre langue, du plus facile au plus difficile. Ils viennent tous de vos messages ;
 * les définitions sont écrites avec ta voix.
 */
const ENTRIES: Entry[] = [
  { word: 'BIBS', kind: 'n. m. pl.', clue: 'Nous deux.' },
  { word: 'MIMS', kind: 'adj.', clue: 'Mignon, en plus doux.' },
  { word: 'ZAZOU', kind: 'n.', clue: 'Toi pour moi, moi pour toi.' },
  { word: 'PANIER', kind: 'n. m.', clue: 'Chez toi, bien au chaud.' },
  { word: 'BANANE', kind: 'n. f.', clue: 'Moi, quand je dis n’importe quoi.' },
  { word: 'BACCORD', kind: 'interj.', clue: 'D’accord, dans notre langue.' },
  { word: 'CHOKBAR', kind: 'adj.', clue: 'Moi, en lisant ton tout premier message.' },
  { word: 'TEUTEUTE', kind: 'n. f.', clue: 'Ce que tu as envoyé au Père Noël pour m’avoir.' },
  { word: 'PORTLAND', kind: 'n. pr.', clue: 'Terre normande, en américain.' },
  { word: 'MANGUITOS', kind: 'n. m. pl.', clue: 'Mes brassards, pour le jacuzzi.' },
]

const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
/** Au bout de ce nombre de lettres ratées sur un mot, un coup de pouce est proposé. */
const HELP_AFTER = 4
/** Temps laissé pour lire le mot trouvé avant de passer au suivant, en millisecondes. */
const ADVANCE = 1500

type Call = { text: string; good: boolean }

/**
 * Le dico des bibs : un pendu sans potence. Un mot de votre langue est caché, sa définition est donnée ;
 * elle propose des lettres. Les bonnes s'écrivent, les mauvaises se grisent, et au bout de quatre ratées
 * elle peut demander une lettre. Dix mots, et on ne peut pas perdre.
 */
export function DicoGame({ onWin }: GameProps) {
  const [index, setIndex] = useState(0)
  /** Les lettres déjà proposées pour le mot en cours. */
  const [tried, setTried] = useState<string[]>([])
  const [call, setCall] = useState<Call | null>(null)
  /** Le dernier mot est trouvé : plus rien ne répond. */
  const [finished, setFinished] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  const guess = useRef<(letter: string) => void>(() => {})

  const entry = ENTRIES[index]
  const letters = entry.word.split('')
  const solved = letters.every((letter) => tried.includes(letter))
  const misses = tried.filter((letter) => !letters.includes(letter)).length

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const propose = (letter: string) => {
    if (solved || finished || tried.includes(letter)) return
    const next = [...tried, letter]
    setTried(next)
    if (!letters.includes(letter)) {
      setCall({ text: `Pas de ${letter} dans ce mot.`, good: false })
      return
    }
    if (!letters.every((each) => next.includes(each))) {
      setCall({ text: 'Bien vu.', good: true })
      return
    }

    // Le mot est complet : on le laisse lire, puis on passe au suivant.
    setCall({ text: 'C’est ça !', good: true })
    const last = index + 1 >= ENTRIES.length
    if (last) setFinished(true)
    timer.current = window.setTimeout(() => {
      if (last) {
        onWin()
        return
      }
      setIndex(index + 1)
      setTried([])
      setCall(null)
    }, ADVANCE)
  }

  /** Le coup de pouce : la première lettre du mot qui manque encore. */
  const help = () => {
    const missing = letters.find((letter) => !tried.includes(letter))
    if (missing) propose(missing)
  }

  // Au clavier d'un ordinateur, taper une lettre la propose.
  useEffect(() => {
    guess.current = propose
  })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return
      const letter = event.key.toUpperCase()
      if (letter.length === 1 && LETTERS.includes(letter)) guess.current(letter)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const hint = call?.text ?? (index === 0 ? 'Touche une lettre pour la proposer.' : 'Le mot suivant.')

  return (
    <>
      <div className="dico" data-solved={solved}>
        <div className="dico__page" key={index}>
          <span className="dico__count">
            {index + 1} / {ENTRIES.length}
          </span>
          <p className="dico__word" aria-label={`Mot de ${letters.length} lettres`}>
            {letters.map((letter, position) => {
              const shown = tried.includes(letter)
              return (
                <span key={position} className="dico__slot" data-shown={shown}>
                  {shown ? letter : ''}
                </span>
              )
            })}
          </p>
          <p className="dico__definition">
            <span className="dico__kind">{entry.kind}</span> {entry.clue}
          </p>
        </div>

        <div className="dico__keys">
          {LETTERS.map((letter) => {
            const used = tried.includes(letter)
            const state = !used ? 'idle' : letters.includes(letter) ? 'right' : 'wrong'
            return (
              <button
                key={`${index}-${letter}`}
                type="button"
                className="dico__key"
                data-state={state}
                aria-label={`Lettre ${letter}`}
                aria-disabled={used || solved}
                onClick={() => propose(letter)}
              >
                {letter}
              </button>
            )
          })}
        </div>
      </div>

      <p className="dico__hint" data-good={call?.good ?? true} aria-live="polite">
        {hint}
      </p>
      <div className="dico__help">
        {misses >= HELP_AFTER && !solved && (
          <button type="button" className="dico__help-button" onClick={help}>
            Un coup de pouce
          </button>
        )}
      </div>
    </>
  )
}
