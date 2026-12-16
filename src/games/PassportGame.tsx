import { useEffect, useState } from 'react'
import type { GameProps } from './types'

type Item = {
  emoji: string
  label: string
  /** Vrai si ça va dans la valise. */
  keep: boolean
  /** La réponse de Winnie quand elle a bien fait. */
  right: string
  /** La réponse de Winnie quand elle s'est trompée (l'objet revient plus tard). */
  wrong: string
}

/*
 * ✏️ Les objets, dans l'ordre où ils arrivent. Ceux qu'il faut garder viennent de vos messages
 * (le sweat gris du 21 novembre, les Samba du 15 décembre, l'appareil photo de la porte 9),
 * les intrus aussi (le panais, les M&M's du 14 octobre, les soquettes, les chaussures bateau, ses soupes).
 */
const ITEMS: Item[] = [
  { emoji: '🧥', label: 'Le sweat gris', keep: true, right: 'Pour l’avion, comme d’habitude.', wrong: 'Tu l’avais dit : le sweat gris dans l’avion.' },
  { emoji: '🥕', label: 'Un panais', keep: false, right: 'C’est de gauche, mais non.', wrong: 'Un panais ? Sérieusement ?' },
  { emoji: '👟', label: 'Tes Samba', keep: true, right: 'Toutes neuves.', wrong: 'Tu viens de les recevoir !' },
  { emoji: '🧦', label: 'Des soquettes', keep: false, right: 'Red flag. Dehors.', wrong: 'Des soquettes ? Fin de l’entretien.' },
  { emoji: '📸', label: 'Ton appareil photo jetable', keep: true, right: 'Il faudra des photos.', wrong: 'Et les photos, alors ?' },
  { emoji: '🍫', label: '1,5 kg de M&M’s peanut butter', keep: false, right: 'Même pas un petit kilo ?', wrong: 'Ça, c’est mon sac à moi.' },
  { emoji: '👞', label: 'Des chaussures bateau', keep: false, right: 'Arrête, on est max.', wrong: 'Arrête avec les chaussures bateau.' },
  { emoji: '🛂', label: 'Ton passeport', keep: true, right: 'Cette fois, tu ne l’oublies pas.', wrong: 'Encore ? 🙄' },
  { emoji: '🥫', label: 'Une soupe à la tomate', keep: false, right: 'Elle reste au chaud.', wrong: 'Même façon gratinée, non.' },
  { emoji: '🐻', label: 'Winnie', keep: true, right: 'Évidemment.', wrong: 'Hein ??' },
]

/** ✏️ Le tampon, puis sa traduction. */
const STAMP = { city: 'Firenze', date: 'Marzo 2027' }
const REVEAL = 'Florence, en mars'

/** Délais de la révélation : la valise se ferme, le passeport s'ouvre, le tampon tombe, la traduction arrive. */
const CLOSE_DELAY = 700
const STAMP_DELAY = 1500
const TRANSLATE_DELAY = 2700
const WIN_DELAY = 3900

type Phase = 'packing' | 'closing' | 'passport' | 'stamped' | 'translated'

/** La valise : garder ce qu'il faut, sortir le reste. Quand elle est bouclée, le passeport révèle la destination. */
export function PassportGame({ onWin }: GameProps) {
  const [queue, setQueue] = useState(() => ITEMS.map((_, index) => index))
  const [packed, setPacked] = useState<number[]>([])
  const [reply, setReply] = useState<{ text: string; good: boolean; id: number } | null>(null)
  const [phase, setPhase] = useState<Phase>('packing')
  const current = queue[0] === undefined ? undefined : ITEMS[queue[0]]

  const packedAll = queue.length === 0

  useEffect(() => {
    if (!packedAll) return
    const timers = [
      window.setTimeout(() => setPhase('closing'), 0),
      window.setTimeout(() => setPhase('passport'), CLOSE_DELAY),
      window.setTimeout(() => setPhase('stamped'), STAMP_DELAY),
      window.setTimeout(() => setPhase('translated'), TRANSLATE_DELAY),
      window.setTimeout(onWin, WIN_DELAY),
    ]
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [packedAll, onWin])

  const decide = (keep: boolean) => {
    if (queue.length === 0) return
    const [index, ...rest] = queue
    const item = ITEMS[index]
    const good = item.keep === keep
    setReply({ text: good ? item.right : item.wrong, good, id: Date.now() })
    if (good) {
      if (keep) setPacked((list) => [...list, index])
      setQueue(rest)
    } else {
      // Mauvais choix : l'objet repasse plus tard.
      setQueue([...rest, index])
    }
  }

  const opened = phase === 'passport' || phase === 'stamped' || phase === 'translated'

  return (
    <div className="passport-game" data-phase={phase}>
      {!opened ? (
        <>
          {/* L'objet et les boutons d'abord : visibles tout de suite, même sur un petit écran. */}
          {current && (
            <div className="packing">
              <div key={`${queue[0]}-${queue.length}`} className="packing__card">
                <span className="packing__emoji" aria-hidden="true">
                  {current.emoji}
                </span>
                <span className="packing__label">{current.label}</span>
              </div>
              <div className="packing__buttons">
                <button type="button" className="button button--outline" onClick={() => decide(false)}>
                  Non merci
                </button>
                <button type="button" className="button" onClick={() => decide(true)}>
                  Dans la valise
                </button>
              </div>
            </div>
          )}
          <p className="packing__reply" data-good={reply?.good} aria-live="polite">
            {reply && <span key={reply.id}>Winnie&nbsp;: {reply.text}</span>}
          </p>
          <div className="suitcase" data-closed={phase === 'closing'}>
            <span className="suitcase__handle" aria-hidden="true" />
            <div className="suitcase__body">
              <span className="suitcase__lid" aria-hidden="true" />
              <ul className="suitcase__items" aria-label="Dans la valise">
                {packed.map((index) => (
                  <li key={index} className="suitcase__item" title={ITEMS[index].label}>
                    {ITEMS[index].emoji}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </>
      ) : (
        <div className="passport" aria-live="polite">
          <div className="passport__page">
            <p className="passport__title">Passeport · Visas</p>
            {(phase === 'stamped' || phase === 'translated') && (
              <p className="passport__stamp">
                <span className="passport__city">{STAMP.city}</span>
                <span className="passport__date">{STAMP.date}</span>
              </p>
            )}
          </div>
          <p className="passport__reveal" data-shown={phase === 'translated'}>
            {REVEAL}
          </p>
        </div>
      )}
    </div>
  )
}
