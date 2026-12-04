import { useState, type FormEvent } from 'react'
import { YEAR } from '../config'
import { ORDER_STATUS, sendOrder, type Sent } from './order'
import type { GameProps } from './types'

type Item = { emoji: string; name: string }

/*
 * ✏️ La carte du brunch : elle coche tout ce qui lui fait envie, et peut ajouter autre chose.
 * Les cinq premiers viennent du petit-déjeuner d'origine ; les trois suivants sont des ajouts, à garder ou à remplacer.
 */
const ITEMS: Item[] = [
  { emoji: '☕', name: 'Café' },
  { emoji: '🥐', name: 'Croissant' },
  { emoji: '🧃', name: 'Jus de cranberry' },
  { emoji: '🥣', name: 'Granola' },
  { emoji: '🥛', name: 'Skyr' },
  { emoji: '🍳', name: 'Œufs brouillés' },
  { emoji: '🥞', name: 'Pancakes' },
  { emoji: '🍓', name: 'Fruits frais' },
]

/** Longueur maximale d'une envie ajoutée à la main, et nombre d'ajouts possibles. */
const MAX_LENGTH = 40
const MAX_EXTRAS = 4

/* Sa commande est gardée sur son appareil, pour la retrouver en rouvrant la porte. */
const ORDER_KEY = `calendrier-avent-${YEAR}-brunch`

function readOrder(): string[] | null {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(ORDER_KEY) ?? 'null')
    const valid = Array.isArray(stored) && stored.length > 0 && stored.every((item) => typeof item === 'string' && item)
    return valid ? (stored as string[]) : null
  } catch {
    return null
  }
}

function saveOrder(order: string[]) {
  try {
    localStorage.setItem(ORDER_KEY, JSON.stringify(order))
  } catch {
    // Stockage indisponible : la commande reste affichée tant que la carte est ouverte.
  }
}

const onCard = (name: string) => ITEMS.some((item) => item.name === name)
const same = (a: string, b: string) => a.toLocaleLowerCase('fr') === b.toLocaleLowerCase('fr')

/** Le texte qu'elle envoie : c'est ce que tu reçois pour faire les courses. */
const messageOf = (order: string[]) => ['Ma commande pour le giga brunch 🥐', ...order.map((name) => `- ${name}`)].join('\n')

/**
 * Le giga brunch : elle coche ce qui lui fait envie sur la carte (et ajoute ce qui manque), puis valide.
 * Vient alors le même ticket que pour le dîner du 11, à envoyer par message (partage du téléphone, ou copie
 * du texte à défaut). En relecture, le ticket s'affiche directement.
 */
export function BrunchGame({ replay = false, onWin }: GameProps) {
  const [saved] = useState(() => (replay ? readOrder() : null))
  /** Ce qui est coché, envies ajoutées comprises. */
  const [picked, setPicked] = useState<string[]>(saved ?? [])
  /** Les envies ajoutées à la main : elles s'affichent à la suite de la carte. */
  const [extras, setExtras] = useState<string[]>(() => (saved ?? []).filter((name) => !onCard(name)))
  /** Le champ « autre envie » est ouvert. */
  const [other, setOther] = useState(false)
  const [text, setText] = useState('')
  /** La commande est validée : on affiche le ticket. */
  const [done, setDone] = useState(saved !== null)
  const [sent, setSent] = useState<Sent>('no')

  /** La commande dans l'ordre de la carte, les ajouts à la fin. */
  const order = [...ITEMS.map((item) => item.name), ...extras].filter((name) => picked.includes(name))

  const toggle = (name: string) => {
    if (onCard(name)) {
      setPicked((list) => (list.includes(name) ? list.filter((item) => item !== name) : [...list, name]))
      return
    }
    // Une envie ajoutée à la main disparaît quand on la décoche.
    setExtras((list) => list.filter((item) => item !== name))
    setPicked((list) => list.filter((item) => item !== name))
  }

  const addOther = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const wish = text.trim().replace(/\s+/g, ' ')
    if (!wish) return
    // Déjà sur la carte ou déjà ajoutée : on la coche, sans doublon.
    const known = [...ITEMS.map((item) => item.name), ...extras].find((name) => same(name, wish))
    if (known) {
      setPicked((list) => (list.includes(known) ? list : [...list, known]))
    } else {
      setExtras((list) => [...list, wish])
      setPicked((list) => [...list, wish])
    }
    setText('')
    setOther(false)
  }

  const confirm = () => {
    if (order.length === 0) return
    saveOrder(order)
    setDone(true)
  }

  const change = () => {
    setSent('no')
    setDone(false)
  }

  const send = async () => {
    const result = await sendOrder(messageOf(order))
    if (result) setSent(result)
  }

  if (done) {
    return (
      <div className="menu">
        <div className="menu__ticket">
          <p className="menu__head">Commande n° 6</p>
          <p className="menu__sub">Giga brunch · chef Winnie</p>
          <ul className="brunch__lines">
            {order.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
          <p className="menu__sub">Livraison au panier</p>
        </div>

        <p className="menu__status" key={sent} data-sent={sent !== 'no'} aria-live="polite">
          {ORDER_STATUS[sent]}
        </p>

        <div className="menu__actions">
          <button type="button" className={sent === 'no' ? 'button' : 'button button--outline'} onClick={send}>
            {sent === 'no' ? 'Envoyer ma commande à Winnie' : 'Renvoyer ma commande'}
          </button>
          {!replay && (
            <button type="button" className={sent === 'no' ? 'button button--outline' : 'button'} onClick={onWin}>
              Voir mon cadeau
            </button>
          )}
          <button type="button" className="menu__change" onClick={change}>
            Changer ma commande
          </button>
        </div>
      </div>
    )
  }

  const count = order.length

  return (
    <div className="brunch">
      <div className="brunch__items">
        {ITEMS.map((item) => (
          <button
            key={item.name}
            type="button"
            className="brunch__item"
            aria-pressed={picked.includes(item.name)}
            onClick={() => toggle(item.name)}
          >
            <span aria-hidden="true">{item.emoji}</span>
            {item.name}
          </button>
        ))}

        {extras.map((name) => (
          <button key={name} type="button" className="brunch__item" aria-pressed="true" onClick={() => toggle(name)}>
            <span aria-hidden="true">✨</span>
            {name}
          </button>
        ))}

        {other ? (
          <form className="menu__other" onSubmit={addOther}>
            <input
              className="menu__input"
              type="text"
              value={text}
              maxLength={MAX_LENGTH}
              placeholder="Ce qui te fait envie"
              aria-label="Autre envie pour le brunch"
              enterKeyHint="done"
              autoComplete="off"
              autoFocus
              onChange={(event) => setText(event.target.value)}
            />
            <button type="submit" className="menu__ok" disabled={!text.trim()}>
              OK
            </button>
          </form>
        ) : (
          extras.length < MAX_EXTRAS && (
            <button type="button" className="brunch__item brunch__other-toggle" onClick={() => setOther(true)}>
              Autre envie…
            </button>
          )
        )}
      </div>

      <p className="brunch__count" aria-live="polite">
        {count === 0 ? 'Rien de coché pour l’instant.' : count === 1 ? 'Une envie cochée.' : `${count} envies cochées.`}
      </p>
      <button type="button" className="button" disabled={count === 0} onClick={confirm}>
        Valider ma commande
      </button>
    </div>
  )
}
