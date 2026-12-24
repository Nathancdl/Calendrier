import { useEffect, useRef, useState } from 'react'
import { FAMILY_GIFTS, familyLink, type FamilyGift } from '../family'
import { useStored } from '../useStored'

/** ✏️ Le suspense, une ligne après l'autre. */
const SUSPENSE = ['Oh là là…', 'Que se passe-t-il encore\u00a0?']
const FIRST_DELAY = 500
const LINE_DELAY = 1700

/**
 * Après le mot de la porte 25 : un moment de suspense, puis un jeu pour chaque couple de sa famille,
 * avec un bouton pour le leur envoyer par message. Le suspense n'est joué que la première fois.
 */
export function FamilyShare({ onClose }: { onClose: () => void }) {
  const [seen, setSeen] = useStored('famille-vue', false)
  const [lines, setLines] = useState(0)
  const [sent, setSent] = useStored<string[]>('famille-envoyes', [])
  const [copied, setCopied] = useState<string | null>(null)
  /** Le lien affiché en clair si ni le partage ni la copie ne marchent. */
  const [fallback, setFallback] = useState<string | null>(null)
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (seen) {
      titleRef.current?.focus({ preventScroll: true })
      return
    }
    const next = window.setTimeout(
      () => (lines < SUSPENSE.length ? setLines(lines + 1) : setSeen(true)),
      lines === 0 ? FIRST_DELAY : LINE_DELAY,
    )
    return () => window.clearTimeout(next)
  }, [seen, setSeen, lines])

  const share = async (family: FamilyGift) => {
    const url = familyLink(family)
    const markSent = () => setSent([...new Set([...sent, family.id])])
    setFallback(null)
    setCopied(null)
    if (navigator.share) {
      try {
        await navigator.share({ text: family.shareText, url })
        markSent()
        return
      } catch (error) {
        // Elle a refermé le partage : rien à faire. Sinon, on copie le lien.
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(`${family.shareText} ${url}`)
      setCopied(family.id)
    } catch {
      setFallback(url)
    }
  }

  if (!seen) {
    return (
      <div className="share-suspense" aria-live="polite">
        {SUSPENSE.slice(0, lines).map((line) => (
          <p key={line} className="finale__line">
            {line}
          </p>
        ))}
      </div>
    )
  }

  return (
    <section className="share">
      <h2 id="gift-title" ref={titleRef} tabIndex={-1} className="gift__title share__title">
        Ta famille aussi a un cadeau
      </h2>
      <p className="game__rule">Un jeu par couple, et leur cadeau au bout. À toi de leur envoyer.</p>
      {FAMILY_GIFTS.map((family) => (
        <div key={family.id} className="share__game">
          <span className="share__emoji" aria-hidden="true">
            {family.shareEmoji}
          </span>
          <p className="share__names">Un jeu pour {family.names}</p>
          <button
            type="button"
            className="button share__button"
            aria-label={`Envoyer le jeu à ${family.names}`}
            onClick={() => share(family)}
          >
            {copied === family.id
              ? 'Lien copié, colle-le dans un message'
              : sent.includes(family.id)
                ? 'Envoyé ♥ Renvoyer'
                : 'Envoyer par message'}
          </button>
        </div>
      ))}
      {fallback && <p className="share__link">{fallback}</p>}
      <button type="button" className="gift__replay" onClick={onClose}>
        Fermer
      </button>
    </section>
  )
}
