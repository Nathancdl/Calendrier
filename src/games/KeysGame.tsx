import { useCallback, useEffect, useState } from 'react'
import { useStored } from '../useStored'
import { BrassKey } from './BrassKey'
import { DuoGame } from './DuoGame'
import { MarketGame } from './MarketGame'

/*
 * Deux clés : chaque jeu donne une clé gravée d'un nombre, et le cadenas attend une heure (12:30).
 */

/** L'habillage de la carte pendant un des deux jeux. */
export type FamilyScene = { theme: string; title: string; rule: string }

const GAMES = [
  {
    theme: 'duo',
    title: 'Lequel de vous deux\u00a0?',
    rule: 'Douze réponses identiques, et la clé est à vous.',
    Component: DuoGame,
    emoji: '👀',
    code: '12',
    skipDelay: 60_000,
  },
  {
    theme: 'marche',
    title: 'Retour du marché',
    rule: 'Tranchez les légumes. Pas les affaires des petites.',
    Component: MarketGame,
    emoji: '🧺',
    code: '30',
    skipDelay: 25_000,
  },
]

const ANSWER = GAMES.map((game) => game.code).join('')
const REVERSED = GAMES.map((game) => game.code).reverse().join('')
const OPENING = 1300

export function KeysGame({ onWin, onScene }: { onWin: () => void; onScene: (scene: FamilyScene | null) => void }) {
  const [keys, setKeys] = useStored<string[]>('cles', [])
  const [playing, setPlaying] = useState<number | null>(null)
  const [canSkip, setCanSkip] = useState(false)
  const game = playing === null ? null : GAMES[playing]

  useEffect(() => {
    onScene(game && { theme: game.theme, title: game.title, rule: game.rule })
    window.scrollTo(0, 0)
    setCanSkip(false)
    if (!game) return
    const timer = window.setTimeout(() => setCanSkip(true), game.skipDelay)
    return () => window.clearTimeout(timer)
  }, [game, onScene])

  const earn = useCallback(() => {
    if (game && !keys.includes(game.code)) setKeys([...keys, game.code])
    setPlaying(null)
  }, [game, keys, setKeys])

  if (game) {
    const { Component, code } = game
    return (
      <div className="keys">
        <Component onWin={earn} code={code} />
        <div className="keys__nav">
          <button type="button" className="game__skip" onClick={() => setPlaying(null)}>
            Retour
          </button>
          {canSkip && (
            <button type="button" className="game__skip" onClick={earn}>
              Passer ce jeu
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="keys">
      <div className="keys__games">
        {GAMES.map(({ title, emoji, code }, index) => {
          const earned = keys.includes(code)
          return (
            <button key={code} type="button" className="keys__game" data-earned={earned} onClick={() => setPlaying(index)}>
              {earned ? (
                <BrassKey className="keys__key" code={code} />
              ) : (
                <span className="keys__emoji" aria-hidden="true">
                  {emoji}
                </span>
              )}
              <span className="keys__title">{title}</span>
              <span className="keys__action">{earned ? 'Rejouer' : 'Jouer'}</span>
            </button>
          )
        })}
      </div>
      <Padlock found={keys.length} onOpen={onWin} />
    </div>
  )
}

function Padlock({ found, onOpen }: { found: number; onOpen: () => void }) {
  const [digits, setDigits] = useState([0, 0, 0, 0])
  const [message, setMessage] = useState('')
  const [wrong, setWrong] = useState(0)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(onOpen, OPENING)
    return () => window.clearTimeout(timer)
  }, [open, onOpen])

  const turn = (index: number, step: number) => {
    if (open) return
    setMessage('')
    setDigits(digits.map((digit, i) => (i === index ? (digit + step + 10) % 10 : digit)))
  }

  const attempt = () => {
    const code = digits.join('')
    if (code === ANSWER) {
      setMessage('Clac.')
      setOpen(true)
      return
    }
    setWrong(wrong + 1)
    setMessage(
      code === REVERSED
        ? '30 h 12, ça n’existe pas. Dans l’autre sens\u00a0?'
        : found < GAMES.length
          ? 'Fermé. Il faut les deux clés.'
          : 'Fermé. Vos deux nombres donnent une heure.',
    )
  }

  return (
    <div className="padlock" data-open={open}>
      <svg className="padlock__shackle" viewBox="0 0 120 60" aria-hidden="true">
        <path d="M22 60V42a38 34 0 0 1 76 0V60" fill="none" stroke="#59606e" strokeWidth="17" />
        <path d="M22 60V42a38 34 0 0 1 76 0V60" fill="none" stroke="#b9c1cf" strokeWidth="12" />
        <path d="M19 60V42a41 37 0 0 1 40-37" fill="none" stroke="#fff" strokeWidth="3" opacity="0.7" />
      </svg>
      {/* La clé relance la secousse à chaque essai raté. */}
      <div className="padlock__body" data-wrong={wrong > 0} key={wrong}>
        {digits.map((digit, index) => (
          <div className="padlock__wheel" key={index}>
            <button type="button" aria-label={`Molette ${index + 1}, plus`} onClick={() => turn(index, 1)}>
              ▲
            </button>
            <span className="padlock__digit" aria-label={`Molette ${index + 1}\u00a0: ${digit}`} role="img">
              <span key={digit}>{digit}</span>
            </span>
            <button type="button" aria-label={`Molette ${index + 1}, moins`} onClick={() => turn(index, -1)}>
              ▼
            </button>
          </div>
        ))}
        <span className="padlock__colon" aria-hidden="true">
          :
        </span>
      </div>
      <button type="button" className="button padlock__open" onClick={attempt} disabled={open}>
        Ouvrir
      </button>
      <p className="padlock__message" aria-live="polite">
        {message || 'Le cadenas attend une heure.'}
      </p>
    </div>
  )
}
