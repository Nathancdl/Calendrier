import { useEffect, useRef, useState } from 'react'
import { Bear } from './Bibs'
import type { GameProps } from './types'

type SuspectId = 'peluche' | 'figurine' | 'winnie'

/* ✏️ Les trois suspects : ils s'appellent tous Winnie, `role` dit lequel. Le coupable, c'est toi (« moi »). */
const SUSPECTS: Array<{ id: SuspectId; role: string }> = [
  { id: 'peluche', role: 'la peluche' },
  { id: 'figurine', role: 'la figurine' },
  { id: 'winnie', role: 'moi' },
]
const CULPRIT: SuspectId = 'winnie'

type Clue = {
  emoji: string
  /** Ce qu'elle trouve. */
  finding: string
  /** Ce que ça prouve, en nommant le suspect concerné : c'est ce qui rend l'enquête lisible. */
  deduction: string
  /** Le suspect que cet indice met hors de cause (aucun pour l'indice qui désigne le coupable). */
  clears?: SuspectId
}

/*
 * ✏️ Les trois indices, écrits avec ta voix. Les deux premiers innocentent chacun un suspect, en disant pourquoi ;
 * le dernier te désigne. Chacun doit se comprendre seul : elle les touche dans l'ordre qu'elle veut.
 */
const CLUES: Clue[] = [
  {
    emoji: '👟',
    finding: 'Des traces de chaussures dans l’entrée.',
    deduction: 'La peluche n’a pas de chaussures : innocente.',
    clears: 'peluche',
  },
  {
    emoji: '🎁',
    finding: 'Un paquet grand comme la main.',
    deduction: 'La figurine fait dix centimètres : innocente.',
    clears: 'figurine',
  },
  {
    emoji: '👃',
    finding: 'Le paquet sent mon parfum.',
    deduction: 'Je suis le seul des trois à en porter.',
  },
]

/** Temps laissé pour lire les aveux avant d'annoncer la victoire, en millisecondes. */
const CONFESSION = 900

/** Ce qui est écrit dans le carnet : l'affaire, le dernier indice examiné, un alibi, ou les aveux. */
type Entry = { kind: 'case' } | { kind: 'clue'; index: number } | { kind: 'alibi'; id: SuspectId } | { kind: 'confession' }

function linesOf(entry: Entry): [string, string] {
  switch (entry.kind) {
    case 'case':
      return ['Quelqu’un a caché ton cadeau.', 'Trois suspects, tous nommés Winnie.']
    case 'clue':
      return [CLUES[entry.index].finding, CLUES[entry.index].deduction]
    case 'alibi':
      return ['Alibi solide.', CLUES.find((clue) => clue.clears === entry.id)?.deduction ?? '']
    case 'confession':
      return ['« J’avoue, c’est moi. »', 'Winnie']
  }
}

/** Une figurine à grosse tête sur son socle : rien à voir avec la peluche, à part le nom. */
function Figurine() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <ellipse cx="32" cy="58.5" rx="17" ry="4.5" fill="#2b1a22" />
      <path d="M25 57V47q7-3.5 14 0v10Z" fill="#c98a3d" />
      <circle cx="16.5" cy="11.5" r="6.5" fill="#c98a3d" />
      <circle cx="47.5" cy="11.5" r="6.5" fill="#c98a3d" />
      <rect x="9" y="10" width="46" height="39" rx="15" fill="#e3ad5c" />
      <circle cx="22.5" cy="30" r="4.8" fill="#17141a" />
      <circle cx="41.5" cy="30" r="4.8" fill="#17141a" />
      <ellipse cx="32" cy="37.5" rx="3" ry="2.2" fill="#4a2a12" />
      {/* le reflet du vinyle */}
      <path d="M14.5 25q2-9 11-11" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" opacity="0.4" />
    </svg>
  )
}

/**
 * La mini-enquête : quelqu'un a caché le cadeau, et les trois suspects s'appellent Winnie (la peluche,
 * la figurine, et « moi »). Elle examine les trois indices (deux innocentent un suspect, le dernier désigne
 * le coupable), puis accuse.
 * Une accusation à côté tombe sur un alibi et elle retente : on ne peut pas perdre.
 */
export function CulpritGame({ gift, onWin }: GameProps) {
  /** Les indices déjà examinés. */
  const [seen, setSeen] = useState<number[]>([])
  const [entry, setEntry] = useState<Entry>({ kind: 'case' })
  const [solved, setSolved] = useState(false)
  /** Nombre d'accusations lancées avant d'avoir tout examiné : la consigne le lui rappelle. */
  const [early, setEarly] = useState(0)
  /** La dernière accusation à côté : la carte du suspect fait « non ». */
  const [wrong, setWrong] = useState<{ id: SuspectId; turn: number } | null>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const ready = seen.length === CLUES.length
  const cleared = new Set(seen.map((index) => CLUES[index].clears))

  const examine = (index: number) => {
    if (solved) return
    if (!seen.includes(index)) setSeen([...seen, index])
    setEntry({ kind: 'clue', index })
    setEarly(0)
  }

  const accuse = (id: SuspectId) => {
    if (solved) return
    if (!ready) {
      setEarly(early + 1)
      return
    }
    if (id !== CULPRIT) {
      setWrong({ id, turn: (wrong?.turn ?? 0) + 1 })
      setEntry({ kind: 'alibi', id })
      return
    }
    setSolved(true)
    setEntry({ kind: 'confession' })
    timer.current = window.setTimeout(onWin, CONFESSION)
  }

  const left = CLUES.length - seen.length
  const hint = solved
    ? 'Tu m’as eu.'
    : early > 0
      ? 'Examine d’abord les trois indices.'
      : left === CLUES.length
        ? 'Touche un indice pour l’examiner.'
        : left === 2
          ? 'Encore deux indices.'
          : left === 1
            ? 'Encore un indice.'
            : 'Qui a fait le coup ? Touche le coupable.'

  const [first, second] = linesOf(entry)
  const entryKey = entry.kind === 'clue' ? `clue-${entry.index}` : entry.kind === 'alibi' ? `alibi-${wrong?.turn}` : entry.kind

  return (
    <>
      <div className="culprit" data-phase={solved ? 'solved' : ready ? 'accuse' : 'clues'}>
        <div className="culprit__lineup">
          {SUSPECTS.map(({ id, role }) => {
            const state = solved && id === CULPRIT ? 'guilty' : cleared.has(id) ? 'cleared' : undefined
            return (
              <button
                key={id}
                type="button"
                className="culprit__suspect"
                data-id={id}
                data-state={state}
                data-no={wrong?.id === id && !solved ? (wrong.turn % 2 ? 'a' : 'b') : undefined}
                aria-label={
                  state === 'guilty'
                    ? `Winnie, ${role} : coupable`
                    : state === 'cleared'
                      ? `Winnie, ${role} : hors de cause`
                      : `Accuser Winnie, ${role}`
                }
                aria-disabled={solved}
                onClick={() => accuse(id)}
              >
                <span className="culprit__mug">
                  {id === 'peluche' ? (
                    <span className="culprit__plush" aria-hidden="true">
                      🧸
                    </span>
                  ) : id === 'figurine' ? (
                    <Figurine />
                  ) : (
                    <Bear />
                  )}
                </span>
                <span className="culprit__plate">
                  <span className="culprit__name">Winnie</span>
                  <span className="culprit__role">{role}</span>
                </span>
                {state && <span className="culprit__stamp">{state === 'guilty' ? 'Coupable' : 'Innocent'}</span>}
              </button>
            )
          })}
        </div>

        <div className="culprit__clues">
          {CLUES.map((clue, index) => {
            const examined = seen.includes(index)
            return (
              <button
                key={clue.emoji}
                type="button"
                className="culprit__clue"
                aria-pressed={examined}
                aria-disabled={solved}
                data-current={entry.kind === 'clue' && entry.index === index}
                onClick={() => examine(index)}
              >
                <span className="culprit__clue-icon" aria-hidden="true">
                  {examined ? clue.emoji : '?'}
                </span>
                Indice {index + 1}
              </button>
            )
          })}
        </div>

        <p className="culprit__note" aria-live="polite">
          <span className="culprit__tab">Affaire n° {gift.day}</span>
          <span key={`${entryKey}-a`} className="culprit__line">
            {first}
          </span>
          <span key={`${entryKey}-b`} className="culprit__line" data-kind={entry.kind}>
            {second}
          </span>
        </p>
      </div>

      <p key={early} className="culprit__hint" data-nudge={early > 0} aria-live="polite">
        {hint}
      </p>
    </>
  )
}
