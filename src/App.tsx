import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Countdown, NextDoorTimer } from './components/Countdown'
import { Door, type DoorState } from './components/Door'
import { GiftDialog } from './components/GiftDialog'
import { Snow } from './components/Snow'
import { CALENDAR_NAME, FOOTER, RECIPIENT, YEAR } from './config'
import { GIFTS, type Gift } from './gifts'
import { DAYS, formatDay, getNow, pastCount, unlockTime, unlockedCount, useNow } from './time'
import { useLastDoor, useOpenedDoors, usePlayedGames } from './useOpenedDoors'

const giftsByDay = new Map(GIFTS.map((gift) => [gift.day, gift]))
const giftFor = (day: number): Gift => giftsByDay.get(day) ?? { day, emoji: '🎁', title: 'Surprise', message: '' }

/** Temps laissé à la porte pour pivoter avant d'afficher le petit mot. */
const REVEAL_DELAY = 800
/** Durée de la métamorphose de la porte 24 en porte 25 : elle se referme, puis son numéro bascule. */
const FLIP_DURATION = 2900
/** La porte cachée derrière la 24. */
const LAST_DAY = 25
/** À partir du 24 à midi (heure de Paris), toucher la porte 25 encore fermée donne un indice de plus. */
const BONUS_CLUE_TIME = Date.UTC(YEAR, 11, 24, 11)
/** ✏️ L'indice bonus : les 463 marches pour monter en haut du Dôme de Florence. */
const BONUS_CLUE = 'Indice bonus\u00a0: 🧗 « 463 marches. » La suite à minuit.'

/** duration : durée d'affichage en millisecondes (2,8 s par défaut). */
type Toast = { id: number; text: string; duration?: number }

export default function App() {
  const now = useNow()
  const unlocked = unlockedCount(now)
  const past = pastCount(now)
  /** Les portes qu'elle a ouvertes elle-même, mémorisées sur cet appareil. */
  const [stored, openDoor] = useOpenedDoors()
  /**
   * Les portes affichées ouvertes : celles des jours passés, d'office (même si la mémoire de l'appareil
   * a été perdue ou qu'elle change de navigateur), plus celles qu'elle a ouvertes elle-même.
   */
  const opened = useMemo<ReadonlySet<number>>(
    () => new Set([...DAYS.filter((day) => day <= past), ...stored]),
    [past, stored],
  )
  const [playedGames, markGamePlayed] = usePlayedGames()
  /** La porte 24 s'est déjà refermée pour devenir la 25. */
  const [lastDoor, showLastDoor] = useLastDoor()
  const lastShown = lastDoor.has(LAST_DAY)
  const lastUnlocked = now >= unlockTime(LAST_DAY)
  /** Vrai pendant l'animation de la métamorphose. */
  const [flipping, setFlipping] = useState(false)
  const [activeDay, setActiveDay] = useState<number | null>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const revealTimer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(revealTimer.current), [])

  useEffect(() => {
    if (!flipping) return
    const timer = window.setTimeout(() => {
      setFlipping(false)
      setToast({
        id: Date.now(),
        text:
          getNow() >= unlockTime(LAST_DAY)
            ? 'Une porte 25\u00a0? Ouvre-la.'
            : getNow() >= BONUS_CLUE_TIME
              ? 'Une porte 25\u00a0? Elle s’ouvre à minuit. Touche-la pour un indice.'
              : 'Une porte 25\u00a0? Elle s’ouvre à minuit.',
      })
    }, FLIP_DURATION)
    return () => window.clearTimeout(timer)
  }, [flipping])

  /** En refermant la carte du 24 après son jeu, la porte 24 se referme et devient la 25. */
  const closeDialog = () => {
    if (activeDay === 24 && playedGames.has(24) && !lastShown) {
      showLastDoor(LAST_DAY)
      setFlipping(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
    }
    setActiveDay(null)
  }

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), toast.duration ?? 2800)
    return () => window.clearTimeout(timer)
  }, [toast])

  const handlePress = useCallback(
    (day: number, state: DoorState) => {
      if (state === 'locked') {
        if (day === LAST_DAY && getNow() >= BONUS_CLUE_TIME) {
          setToast({ id: Date.now(), text: BONUS_CLUE, duration: 6000 })
          return
        }
        setToast({ id: Date.now(), text: `Au panier ! La porte ${day} s’ouvre le ${formatDay(day)}.` })
        return
      }
      window.clearTimeout(revealTimer.current)
      if (state === 'open') {
        setActiveDay(day)
        return
      }
      openDoor(day)
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      revealTimer.current = window.setTimeout(() => setActiveDay(day), calm ? 0 : REVEAL_DELAY)
    },
    [openDoor],
  )

  const stateOf = (day: number): DoorState =>
    day === LAST_DAY
      ? !lastUnlocked
        ? 'locked'
        : stored.has(LAST_DAY)
          ? 'open'
          : 'ready'
      : day > unlocked
        ? 'locked'
        : opened.has(day)
          ? 'open'
          : 'ready'
  const openedCount = DAYS.filter((day) => stateOf(day) === 'open').length
  const lastWaiting = lastShown && stateOf(LAST_DAY) === 'ready' ? 1 : 0
  const waiting = unlocked - openedCount + lastWaiting
  /** La porte 25 est là, mais pas encore le 25 : on compte les heures jusqu'à minuit. */
  const lastTomorrow = lastShown && !lastUnlocked

  return (
    <>
      <Snow />

      <div className="page">
        <header className="intro">
          <p className="eyebrow">
            {CALENDAR_NAME} · {YEAR}
          </p>
          <h1 className="intro__title">
            Pour toi, <em>{RECIPIENT}</em>
          </h1>
          <p className="intro__lede">24 portes, 24 petites attentions. Une chaque jour, jusqu’à Noël.</p>

          {unlocked === 0 ? (
            <section className="status" aria-label="Décompte avant le 1er décembre">
              <p className="status__label">La première porte s’ouvre dans</p>
              <Countdown target={unlockTime(1)} now={now} />
            </section>
          ) : (
            <section className="status" aria-label="Où en est le calendrier">
              <p className="status__headline">
                {waiting > 1
                  ? `${waiting} portes t’attendent`
                  : waiting === 1
                    ? 'Une porte t’attend'
                    : unlocked < 24 || lastTomorrow
                      ? 'À demain pour la suite'
                      : 'Joyeux Noël ♥'}
              </p>
              {unlocked < 24 ? (
                <p className="status__next">
                  Encore un dodo : prochaine porte dans{' '}
                  <NextDoorTimer target={unlockTime(unlocked + 1)} now={now} />
                </p>
              ) : (
                lastTomorrow && (
                  <>
                    <p className="status__next">
                      Encore un dodo : dernière porte dans <NextDoorTimer target={unlockTime(LAST_DAY)} now={now} />
                    </p>
                    {now >= BONUS_CLUE_TIME && (
                      <p className="status__next">Un indice bonus t’attend derrière la porte 25.</p>
                    )}
                  </>
                )
              )}
              <div className="progress">
                <div className="progress__dots" aria-hidden="true">
                  {DAYS.map((day) => (
                    <span key={day} className="progress__dot" data-lit={stateOf(day) === 'open'} />
                  ))}
                </div>
                <p className="progress__text">
                  {openedCount} / 24 {openedCount < 2 ? 'porte ouverte' : 'portes ouvertes'}
                </p>
              </div>
            </section>
          )}
        </header>

        <main className="board">
          <div className="board__grid">
            {DAYS.map((day) => {
              // Une fois son jeu gagné, la porte 24 laisse sa place à la 25 (même emplacement, même bouton).
              const shown = day === 24 && lastShown ? LAST_DAY : day
              const gift = giftFor(shown)
              return (
                <Door
                  key={day}
                  day={shown}
                  state={stateOf(shown)}
                  emoji={gift.emoji}
                  title={gift.title}
                  onPress={handlePress}
                  flipFrom={shown === LAST_DAY && flipping ? 24 : undefined}
                />
              )
            })}
          </div>
        </main>

        <footer className="footer">{FOOTER}</footer>
      </div>

      <div className="toast" role="status">
        {toast && <p key={toast.id}>{toast.text}</p>}
      </div>

      <GiftDialog
        gift={activeDay === null ? null : giftFor(activeDay)}
        gamePlayed={activeDay !== null && playedGames.has(activeDay)}
        openedDays={opened}
        onGameDone={markGamePlayed}
        onClose={closeDialog}
      />
    </>
  )
}
