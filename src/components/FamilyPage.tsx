import { useCallback, useEffect, useRef, useState, type ComponentType } from 'react'
import { YEAR } from '../config'
import { FAMILY_SIGNATURE, type FamilyGift, type FamilyId } from '../family'
import { ClassGame } from '../games/ClassGame'
import { KeysGame, type FamilyScene } from '../games/KeysGame'
import { NightGame } from '../games/NightGame'
import { SyrupGame } from '../games/SyrupGame'
import { forget, useStored } from '../useStored'
import { Snow } from './Snow'

type FamilyGame = {
  title: string
  rule: string
  Component: ComponentType<{ onWin: () => void; onScene: (scene: FamilyScene | null) => void }>
  wonText: string
  /** Délai avant de proposer « Passer le jeu », en millisecondes. Sans délai, on ne le propose pas. */
  skipDelay?: number
}

const GAMES: Record<FamilyId, FamilyGame> = {
  classe: {
    title: 'La classe de maîtresse Caroline',
    rule: 'Quatre élèves, quatre questions. Il faut aller leur demander pour de vrai.',
    Component: ClassGame,
    wonText: 'Bravo maîtresse ♥',
    // Aller poser les questions prend du temps : on ne propose pas de passer trop tôt.
    skipDelay: 60_000,
  },
  sirop: {
    title: 'Vous avez oublié le sirop',
    rule: 'À deux sur le même téléphone\u00a0: un aux érables, un à la bouteille.',
    Component: SyrupGame,
    wonText: 'Bouteille pleine ♥',
    skipDelay: 20_000,
  },
  dodo: {
    title: 'Mamie et papi de garde',
    rule: 'Couchez les deux petites, puis sortez sans bruit.',
    Component: NightGame,
    wonText: 'Elles dorment ♥',
    skipDelay: 25_000,
  },
  cles: {
    title: 'Deux clés pour un cadeau',
    rule: 'Deux jeux à faire ensemble. Chacun cache une clé.',
    Component: KeysGame,
    wonText: 'Midi trente, à table\u00a0!',
  },
}

/** Temps laissé pour savourer la fin du jeu avant d'afficher le cadeau. */
const CELEBRATION = 1600

/** La page secrète d'un couple : son jeu, puis son cadeau. */
export function FamilyPage({ family }: { family: FamilyGift }) {
  const { title, rule, Component, wonText, skipDelay } = GAMES[family.id]
  const [played, setPlayed] = useStored(`famille-${family.id}`, false)
  // Décidé à l'ouverture : gagner ne doit pas faire disparaître l'écran de victoire.
  const [phase, setPhase] = useState<'game' | 'note'>(played ? 'note' : 'game')
  /** Certains jeux en contiennent d'autres : ils changent alors le titre et les couleurs de la carte. */
  const [scene, setScene] = useState<FamilyScene | null>(null)
  const [won, setWon] = useState(false)
  const [canSkip, setCanSkip] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    document.title = `Pour ${family.names}`
    return () => window.clearTimeout(timer.current)
  }, [family.names])

  useEffect(() => {
    if (phase !== 'game' || skipDelay === undefined) return
    const skip = window.setTimeout(() => setCanSkip(true), skipDelay)
    return () => window.clearTimeout(skip)
  }, [phase, skipDelay])

  const showNote = useCallback(() => {
    setPlayed(true)
    setPhase('note')
    window.scrollTo(0, 0)
  }, [setPlayed])

  const handleWin = useCallback(() => {
    setWon(true)
    setPlayed(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(showNote, CELEBRATION)
  }, [setPlayed, showNote])

  const replay = () => {
    // La classe garde ses gommettes en mémoire, le cadenas ses clés : on repart de zéro.
    forget('classe')
    forget('cles')
    setWon(false)
    setCanSkip(skipDelay !== undefined)
    setPhase('game')
  }

  return (
    <>
      <Snow />
      <main className="family">
        <p className="eyebrow">Noël {YEAR}</p>
        <h1 className="family__names">Pour {family.names}</h1>

        <article className="gift__card family__card" data-game={phase === 'game' ? (scene?.theme ?? family.id) : undefined} data-revealed={phase === 'note'} key={phase}>
          {phase === 'game' ? (
            <div className="game">
              <h2 className="gift__title">{scene?.title ?? title}</h2>
              <p className="game__rule">{scene?.rule ?? rule}</p>
              <Component onWin={handleWin} onScene={setScene} />
              <div className="game__footer">
                {won ? (
                  <p className="game__won">{wonText}</p>
                ) : (
                  canSkip && (
                    <button type="button" className="game__skip" onClick={showNote}>
                      Passer le jeu
                    </button>
                  )
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="gift__seal" aria-hidden="true">
                {family.emoji}
              </div>
              <h2 className="gift__title">{family.title}</h2>
              <p className="gift__message">{family.message}</p>
              <p className="gift__signature">— {FAMILY_SIGNATURE}</p>
              <div className="gift__actions">
                <a className="button" href={family.pdf ? `${import.meta.env.BASE_URL}${family.pdf}` : family.url} target="_blank" rel="noreferrer">
                  {family.pdfLabel}
                </a>
                <button type="button" className="gift__replay" onClick={replay}>
                  Rejouer
                </button>
              </div>
            </>
          )}
        </article>
      </main>
    </>
  )
}
