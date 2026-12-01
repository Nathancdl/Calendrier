import { useEffect, useRef, useState, type PointerEvent } from 'react'
import type { GameProps } from './types'

type Track = {
  artist: string
  title: string
  /** L'anecdote affichée sur l'écran du baladeur quand ce titre est sélectionné. Facultative, deux lignes au plus. */
  note?: string
}

/*
 * ✏️ Les 24 titres de la playlist, dans le même ordre que la vraie.
 * Pour ajouter ou changer une anecdote : écris-la dans `note`, entre apostrophes, sur la ligne du titre.
 * Reste court (une phrase ou deux), l'écran du baladeur est petit.
 */
const PLAYLIST: Track[] = [
  {
    artist: 'Carly Rae Jepsen',
    title: 'Call Me Maybe',
    note: '2012, l’année de ton premier message. C’est toi qui as écrit la première.',
  },
  { artist: '1995', title: 'La source', note: 'Le rap de nos quinze ans.' },
  {
    artist: 'Orelsan',
    title: 'La terre est ronde',
    note: 'On a fait le tour, et on est revenus au même endroit.',
  },
  { artist: 'Rihanna', title: 'We Found Love', note: 'On a mis quatorze ans, mais on l’a trouvé.' },
  { artist: 'Colonel Reyel', title: 'Aurélie', note: 'Le showcase « Back to the 2010s ». Ton rêve, paraît-il.' },
  { artist: 'Danyl', title: 'Brouillon', note: 'Celle que tu trouves très joyeuse, très baume au cœur.' },
  { artist: 'Kygo', title: 'Hold On Me', note: 'Mon Kygo. Tu vois très bien de quelle époque je parle.' },
  {
    artist: 'Worlds Apart',
    title: 'Baby Come Back',
    note: 'Le groupe à qui je dois mon prénom. Et un titre qui tombe bien.',
  },
  {
    artist: 'Gavin DeGraw',
    title: 'I Don’t Want to Be',
    note: 'Le générique des Frères Scott. C’est toi qui avais fait le lien.',
  },
  { artist: 'Disiz', title: 'Rencontre', note: 'Pour le 30 septembre.' },
  { artist: 'Oklou', title: 'god’s chariots', note: 'Celle que je t’ai envoyée un matin d’octobre.' },
  { artist: 'Danyl', title: 'Galbi', note: 'Parce que ça veut dire « mon cœur ».' },
  { artist: 'Diam’s', title: 'Jeune demoiselle', note: 'Elle cherchait quelqu’un. J’ai postulé.' },
  { artist: 'TIF', title: 'BZMOR', note: 'Tu étais à sa release party. La prochaine, on y va à deux.' },
  { artist: 'Feu! Chatterton', title: 'Monde nouveau', note: 'Le concert où tu as croisé Danyl.' },
  { artist: 'Lomepal', title: 'Trop beau', note: 'Trop beau pour être vrai ? Et pourtant.' },
  { artist: 'The Weeknd', title: 'Gasoline', note: 'Celle-là, je l’ai piquée dans ta playlist.' },
  { artist: 'Danyl', title: 'Zendaya', note: 'Dans ton top 4 de Danyl.' },
  { artist: 'K.Maro', title: 'Femme Like U', note: 'La pop de l’époque, la vraie.' },
  { artist: 'Booba', title: 'DKR', note: 'Tu l’écoutes à Dakar. C’était fait exprès.' },
  { artist: 'Magenta Club', title: 'Assez ?', note: 'Un des miens. Tu avais trouvé ça pas mal.' },
  {
    artist: 'Ino Casablanca',
    title: 'PA’TOUCH (A COLORS SHOW)',
    note: 'Encore une que j’ai piquée dans ta playlist.',
  },
  {
    artist: 'Flora Fishbach',
    title: 'Un autre que moi',
    note: 'Celle de ma playlist que tu avais dans la tête sans retrouver le titre.',
  },
  { artist: 'Danyl', title: 'Ti amo', note: 'Ta préférée. Je la garde pour la fin.' },
]

const LAST = PLAYLIST.length - 1
/** Angle de molette à parcourir pour passer d'un titre au suivant, en degrés. */
const STEP = 26
/** En dessous de ce mouvement, un appui sur la molette compte comme un simple toucher. */
const TAP_LIMIT = 6

const clamp = (value: number) => Math.min(LAST, Math.max(0, value))

type Drag = { angle: number; carry: number; moved: number }

/** Le triangle de lecture, dessiné : le caractère ▶ devient un emoji sur certains téléphones. */
const PlayIcon = () => (
  <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
    <path d="M6.5 3.6v12.8a1 1 0 0 0 1.5.85l10.2-6.4a1 1 0 0 0 0-1.7L8 2.75a1 1 0 0 0-1.5.85Z" fill="currentColor" />
  </svg>
)

/**
 * Un baladeur à molette : on fait tourner la molette au doigt pour faire défiler les titres,
 * et quand on arrive au dernier, le bouton du milieu lance la playlist :
 * il ouvre le lien du cadeau (Spotify) dans un nouvel onglet, et le mot l'attend au retour.
 */
export function PlayerGame({ gift, replay = false, onWin }: GameProps) {
  const wheelRef = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const listenUrl = gift.link?.url
  const [index, setIndex] = useState(0)
  /**
   * Le dernier titre a été atteint au moins une fois : la lecture est débloquée.
   * Quand elle rouvre le baladeur depuis le mot, elle l'est tout de suite.
   */
  const [reached, setReached] = useState(replay)
  /** Rotation de la molette, pour qu'elle suive le doigt à l'écran. */
  const [turn, setTurn] = useState(0)
  /** Compte les appuis trop précoces sur lecture, pour rejouer le petit rappel. */
  const [tooEarly, setTooEarly] = useState(0)

  useEffect(() => {
    if (index === LAST) setReached(true)
  }, [index])

  const move = (delta: number) => setIndex((current) => clamp(current + delta))

  /** Angle du doigt autour du centre de la molette, en degrés (croît dans le sens des aiguilles d'une montre). */
  const angleOf = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return (
      (Math.atan2(event.clientY - (box.top + box.height / 2), event.clientX - (box.left + box.width / 2)) * 180) /
      Math.PI
    )
  }

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    if (!state) return
    const angle = angleOf(event)
    let delta = angle - state.angle
    // Passage par ±180° : on garde le plus petit des deux chemins.
    if (delta > 180) delta -= 360
    if (delta < -180) delta += 360
    state.angle = angle
    state.moved += Math.abs(delta)
    state.carry += delta
    setTurn((current) => current + delta)
    while (state.carry >= STEP) {
      state.carry -= STEP
      move(1)
    }
    while (state.carry <= -STEP) {
      state.carry += STEP
      move(-1)
    }
  }

  const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    const state = drag.current
    drag.current = null
    if (!state || state.moved >= TAP_LIMIT) return
    // Un simple toucher : moitié droite = titre suivant, moitié gauche = titre précédent.
    const box = event.currentTarget.getBoundingClientRect()
    move(event.clientX >= box.left + box.width / 2 ? 1 : -1)
  }

  const hint = !reached
    ? tooEarly > 0
      ? 'Pas si vite : va d’abord jusqu’au dernier titre'
      : 'Fais tourner la molette avec ton doigt'
    : replay
      ? 'Appuie sur lecture pour relancer la playlist'
      : 'Tu es au bout : appuie sur lecture'

  return (
    <>
      <div className="player">
        <div className="player__screen">
          <p className="player__bar">
            <span>♪ La playlist des bibs</span>
            <span>
              {index + 1} / {PLAYLIST.length}
            </span>
          </p>
          <ol className="player__list" aria-live="polite">
            {[-1, 0].map((offset) => {
              const track = PLAYLIST[index + offset]
              return (
                <li key={offset} data-current={offset === 0} aria-hidden={offset !== 0}>
                  {track && (
                    <>
                      <span className="player__title">{track.title}</span>
                      <span className="player__artist">{track.artist}</span>
                    </>
                  )}
                </li>
              )
            })}
          </ol>
          <p className="player__note" key={index} aria-live="polite">
            {PLAYLIST[index].note}
          </p>
          <div className="player__progress" aria-hidden="true">
            <span style={{ width: `${(index / LAST) * 100}%` }} />
          </div>
        </div>

        <div
          ref={wheelRef}
          className="player__wheel"
          role="slider"
          tabIndex={0}
          aria-label="Molette : fais défiler les titres"
          aria-valuemin={1}
          aria-valuemax={PLAYLIST.length}
          aria-valuenow={index + 1}
          aria-valuetext={`${PLAYLIST[index].title}, ${PLAYLIST[index].artist}`}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId)
            drag.current = { angle: angleOf(event), carry: 0, moved: 0 }
          }}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => {
            drag.current = null
          }}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
              event.preventDefault()
              move(1)
            } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
              event.preventDefault()
              move(-1)
            }
          }}
          onContextMenu={(event) => event.preventDefault()}
        >
          <span className="player__grip" style={{ transform: `rotate(${turn}deg)` }} aria-hidden="true" />
          <span className="player__arrow player__arrow--back" aria-hidden="true">
            ◂◂
          </span>
          <span className="player__arrow player__arrow--next" aria-hidden="true">
            ▸▸
          </span>
          {reached && listenUrl ? (
            // Un vrai lien : c'est ce qui ouvre le plus sûrement l'appli Spotify sur un téléphone.
            <a
              className="player__play"
              data-ready="true"
              href={listenUrl}
              target="_blank"
              rel="noreferrer"
              draggable={false}
              aria-label="Lancer la playlist sur Spotify"
              // Le bouton du milieu ne doit pas faire tourner la molette.
              onPointerDown={(event) => event.stopPropagation()}
              onClick={onWin}
            >
              <PlayIcon />
            </a>
          ) : (
            <button
              type="button"
              className="player__play"
              data-ready={reached}
              aria-label={reached ? 'Lancer la playlist' : 'Lecture : fais d’abord défiler jusqu’au dernier titre'}
              onPointerDown={(event) => event.stopPropagation()}
              onClick={() => (reached ? onWin() : setTooEarly((count) => count + 1))}
            >
              <PlayIcon />
            </button>
          )}
        </div>
      </div>

      <p className="player__hint" key={reached ? 'ready' : `wait-${tooEarly}`} data-nudge={tooEarly > 0 && !reached}>
        {hint}
      </p>
    </>
  )
}
