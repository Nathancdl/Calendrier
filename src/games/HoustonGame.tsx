import { useEffect, useMemo, useState } from 'react'

/** ✏️ Le message codé, en alphabet radio : la première lettre de chaque mot. Une espace sépare les mots du message. */
const MESSAGE: Array<[string, string] | null> = [
  ['Lima', 'L'],
  ['Yankee', 'Y'],
  ['Sierra', 'S'],
  null,
  ['Romeo', 'R'],
  ['Oscar', 'O'],
  ['Uniform', 'U'],
  ['Golf', 'G'],
  ['Echo', 'E'],
]
const CODES = MESSAGE.filter((entry): entry is [string, string] => entry !== null)
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'

/** Quatre lettres au choix, dont la bonne, dans un ordre qui ne bouge pas d'un rendu à l'autre. */
function choicesFor(letter: string, seed: number): string[] {
  const others = ALPHABET.split('').filter((candidate) => candidate !== letter)
  const picked = new Set<string>()
  let index = (seed * 7 + letter.charCodeAt(0)) % others.length
  while (picked.size < 3) {
    picked.add(others[index % others.length])
    index += 5 + seed
  }
  const list = [...picked]
  list.splice((seed * 3 + 1) % 4, 0, letter)
  return list
}

/** La tour de contrôle : chaque mot radio cache une lettre, à retrouver jusqu'au message complet. */
export function HoustonGame({ onWin }: { onWin: () => void }) {
  const [found, setFound] = useState(0)
  const [wrong, setWrong] = useState<string | null>(null)
  const done = found >= CODES.length
  const current = CODES[found]
  const choices = useMemo(() => (current ? choicesFor(current[1], found) : []), [current, found])

  useEffect(() => {
    if (!done) return
    const timer = window.setTimeout(onWin, 900)
    return () => window.clearTimeout(timer)
  }, [done, onWin])

  const pick = (letter: string) => {
    if (!current || done) return
    if (letter === current[1]) {
      setFound((value) => value + 1)
      setWrong(null)
    } else {
      setWrong(letter)
    }
  }

  let seen = 0
  return (
    <div className="houston" data-done={done}>
      <div className="houston__screen" aria-live="polite">
        <p className="houston__label">Message reçu</p>
        <p className="houston__word">{current ? `« ${current[0]} »` : 'Terminé.'}</p>
        <p className="houston__decoded" aria-label="Message décodé">
          {MESSAGE.map((entry, index) => {
            if (!entry) return <span key={index} className="houston__gap" />
            const shown = seen++ < found
            return (
              <span key={index} className="houston__slot" data-shown={shown}>
                {shown ? entry[1] : ''}
              </span>
            )
          })}
        </p>
      </div>
      {!done && (
        <div className="houston__keys">
          {choices.map((letter) => (
            <button
              key={`${found}-${letter}`}
              type="button"
              className="houston__key"
              data-wrong={wrong === letter}
              onClick={() => pick(letter)}
            >
              {letter}
            </button>
          ))}
        </div>
      )}
      <p className="houston__hint">
        {done ? 'Bien reçu, tour de contrôle.' : wrong ? 'Ça grésille… Alpha, c’est A. Bravo, c’est B.' : 'Quelle lettre cache ce mot ?'}
      </p>
    </div>
  )
}
