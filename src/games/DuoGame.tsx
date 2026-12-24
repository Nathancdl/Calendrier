import { useCallback, useEffect, useRef, useState } from 'react'
import { BrassKey } from './BrassKey'

/*
 * Lequel de vous deux ? : le téléphone est à plat entre les deux joueurs, chacun répond en secret de son côté.
 * Chaque réponse identique avance l'horloge d'une heure. À midi, la clé tombe.
 */

/** ✏️ Celui qui joue en haut de l'écran, puis celui qui joue en bas. */
const PLAYERS = ['Romane', 'Cecilia']

/** ✏️ Les questions, dans un ordre tiré au hasard. Celles qui fâchent reviennent à la fin. */
const QUESTIONS = [
  'Qui ronfle le plus fort\u00a0?',
  'Qui dit «\u00a0cinq minutes\u00a0» et met une heure\u00a0?',
  'Qui cède en premier devant les petites\u00a0?',
  'Qui n’a jamais de batterie\u00a0?',
  'Qui perd toujours ses clés\u00a0?',
  'Qui fait semblant de dormir quand une petite appelle\u00a0?',
  'Qui finit les assiettes des petites\u00a0?',
  'Qui conduit le mieux\u00a0?',
  'Qui laisse traîner ses chaussettes\u00a0?',
  'Qui s’endort devant le film\u00a0?',
  'Qui prend toute la couette\u00a0?',
  'Qui dit «\u00a0comme tu veux\u00a0» puis n’est pas d’accord\u00a0?',
  'Qui cuisine le mieux\u00a0?',
  'Qui mange le dernier carré de chocolat sans le dire\u00a0?',
  'Qui se perd même avec le GPS\u00a0?',
  'Qui a fait le premier pas\u00a0?',
  'Qui pleure devant les dessins animés\u00a0?',
  'Qui triche aux jeux de société\u00a0?',
  'Qui raconte toujours les mêmes histoires\u00a0?',
  'Qui commande des trucs inutiles sur Internet\u00a0?',
  'Qui dit «\u00a0on y va\u00a0» et reste parler vingt minutes\u00a0?',
  'Qui est à éviter avant le café\u00a0?',
  'Qui a toujours froid\u00a0?',
  'Qui chante faux sous la douche\u00a0?',
  'Qui entre dans une pièce et oublie pourquoi\u00a0?',
  'Qui a toujours raison\u00a0?',
]

const HOURS = 12
const AGREED = 1700
const END = 3800

type Answers = [number | null, number | null]
const NOBODY: Answers = [null, null]

function shuffled<T>(list: T[]) {
  const copy = [...list]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

export function DuoGame({ onWin, code }: { onWin: () => void; code: string }) {
  const [step, setStep] = useState<'intro' | 'play' | 'end'>('intro')
  const toEnd = useCallback(() => setStep('end'), [])

  useEffect(() => {
    if (step !== 'end') return
    const timer = window.setTimeout(onWin, END)
    return () => window.clearTimeout(timer)
  }, [step, onWin])

  if (step === 'intro') {
    return (
      <div className="duo">
        <Dial hours={0} large />
        <p className="duo__line">Posez le téléphone à plat entre vous, face à face.</p>
        <p className="duo__line">Répondez chacun de votre côté, sans vous concerter. À chaque réponse identique, l’horloge avance.</p>
        <button type="button" className="button duo__start" onClick={() => setStep('play')}>
          On est installés
        </button>
      </div>
    )
  }
  if (step === 'play') return <Duel onDone={toEnd} />
  return (
    <div className="duo duo--end">
      <Dial hours={HOURS} large />
      <BrassKey className="duo__key" code={code} />
      <p className="duo__verdict">Douze fois d’accord.</p>
      <p className="duo__line">Il est midi. Retenez le nombre de la clé.</p>
    </div>
  )
}

function Duel({ onDone }: { onDone: () => void }) {
  const root = useRef<HTMLDivElement>(null)
  const revealedAt = useRef(0)
  const [queue, setQueue] = useState(() => shuffled(QUESTIONS))
  const [answers, setAnswers] = useState<Answers>(NOBODY)
  const [hours, setHours] = useState(0)
  const revealed = answers[0] !== null && answers[1] !== null
  const agreed = revealed && answers[0] === answers[1]

  // Sur un petit écran, les deux côtés doivent se voir ensemble.
  useEffect(() => {
    root.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  useEffect(() => {
    if (!revealed) return
    revealedAt.current = performance.now()
    if (!agreed) return
    const timer = window.setTimeout(() => {
      if (hours + 1 >= HOURS) {
        onDone()
        return
      }
      setHours(hours + 1)
      setQueue((list) => list.slice(1))
      setAnswers(NOBODY)
    }, AGREED)
    return () => window.clearTimeout(timer)
  }, [revealed, agreed, hours, onDone])

  const answer = (player: number, choice: number) =>
    setAnswers((now) => {
      if (now[player] !== null) return now
      const next: Answers = [...now]
      next[player] = choice
      return next
    })

  const next = () => {
    // Un doigt encore posé après sa réponse ne doit pas sauter le débat.
    if (performance.now() - revealedAt.current < 500) return
    setQueue(([first, ...rest]) => [...rest, first])
    setAnswers(NOBODY)
  }

  return (
    <div className="duo duo--play" ref={root}>
      {PLAYERS.map((name, player) => {
        const other = PLAYERS[1 - player]
        const theirs = answers[1 - player]
        return (
          <section className="duo__side" data-side={player} data-result={revealed ? (agreed ? 'yes' : 'no') : undefined} aria-label={`Côté de ${name}`} key={name}>
            <p className="duo__name">{name}</p>
            {revealed ? (
              <>
                <p className="duo__result">{agreed ? `D’accord\u00a0: ${PLAYERS[answers[player] ?? 0]}.` : 'Pas d’accord\u00a0!'}</p>
                {!agreed && (
                  <>
                    <p className="duo__said">
                      {other} a répondu {theirs === 1 - player ? '«\u00a0moi\u00a0»' : '«\u00a0toi\u00a0»'}.
                    </p>
                    <button type="button" className="duo__next" onClick={next}>
                      Suivante
                    </button>
                  </>
                )}
              </>
            ) : answers[player] !== null ? (
              <p className="duo__result">Noté. On attend {other}.</p>
            ) : (
              <>
                <p className="duo__question">{queue[0]}</p>
                <div className="duo__choices">
                  {[player, 1 - player].map((choice) => (
                    // Dès l'appui : deux doigts en même temps ne donnent pas toujours deux « clics ».
                    <button type="button" key={choice} onPointerDown={() => answer(player, choice)} onClick={() => answer(player, choice)}>
                      {choice === player ? 'Moi' : PLAYERS[choice]}
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>
        )
      })}
      <Dial hours={hours + (agreed ? 1 : 0)} />
    </div>
  )
}

/** L'horloge : une heure de plus à chaque réponse identique. */
function Dial({ hours, large = false }: { hours: number; large?: boolean }) {
  return (
    <svg className="duo__dial" data-large={large} viewBox="0 0 120 120" role="img" aria-label={`${hours} sur ${HOURS}`}>
      <circle cx="60" cy="60" r="57" fill="#fff6e2" stroke="#d9a441" strokeWidth="5" />
      {Array.from({ length: HOURS }, (_, index) => (
        <circle
          key={index}
          className="duo__hour"
          data-lit={index < hours}
          cx={60 + Math.sin(((index + 1) * Math.PI) / 6) * 43}
          cy={60 - Math.cos(((index + 1) * Math.PI) / 6) * 43}
          r={index === HOURS - 1 ? 6.5 : 5}
        />
      ))}
      <path className="duo__hand" d="M57 66L58.5 28L60 24L61.5 28L63 66Z" style={{ transform: `rotate(${hours * 30}deg)` }} />
      <circle cx="60" cy="60" r="6" fill="#2b1a22" />
    </svg>
  )
}
