import { useEffect, useState } from 'react'
import { YEAR } from './config'

export const DAYS = Array.from({ length: 24 }, (_, i) => i + 1)

/*
 * En développement uniquement, on peut simuler une date pour tester :
 *   http://localhost:5173/?date=2026-12-05
 *   http://localhost:5173/?date=2026-11-30T23:59:50   (pour voir le passage à minuit)
 * Une fois le site en ligne, ce paramètre est ignoré : pas de triche possible… sauf avec la clé ci-dessous.
 */

/*
 * La clé de test, gardée exprès pour pouvoir essayer chaque porte sur le vrai site avant son jour :
 *   https://calendrier-des-zozo.vercel.app/?cle=dda13bc0&date=2026-12-05T08:00
 * Avec &cle=… dans l'adresse, ?date et ?reset marchent aussi en ligne (sur l'appareil qui ouvre ce lien).
 * Sans la clé, rien ne change : les portes s'ouvrent à leur heure.
 */
const TEST_KEY = 'dda13bc0'

/** Vrai quand les paramètres de test (?date, ?reset) sont autorisés. */
export const TEST_ACCESS =
  import.meta.env.DEV || new URLSearchParams(window.location.search).get('cle') === TEST_KEY

function readOffset(): number {
  if (!TEST_ACCESS) return 0
  const raw = new URLSearchParams(window.location.search).get('date')
  if (!raw) return 0
  const simulated = new Date(raw.includes('T') ? raw : `${raw}T09:00:00`).getTime()
  return Number.isNaN(simulated) ? 0 : simulated - Date.now()
}

const offset = readOffset()

export const getNow = () => Date.now() + offset

/** Dernier jour où elle est à Dakar : jusque-là, les portes s'ouvrent à minuit heure de Dakar. */
const LAST_DAY_IN_DAKAR = 4

/**
 * Instant où la porte s'ouvre : minuit là où elle se trouve ce jour-là, quel que soit le réglage
 * de l'heure sur l'appareil. Du 1er au 4 décembre, minuit à Dakar (même heure que UTC) ;
 * à partir du 5, minuit en France (UTC+1 en décembre, soit 23 h UTC la veille).
 */
export const unlockTime = (day: number) => Date.UTC(YEAR, 11, day, day <= LAST_DAY_IN_DAKAR ? 0 : -1)

/** Nombre de portes déjà déverrouillées (0 avant le 1er décembre, 24 à partir du 24). */
export const unlockedCount = (now: number) => DAYS.filter((day) => unlockTime(day) <= now).length

/**
 * Nombre de portes dont le jour est passé (la porte suivante est déjà déverrouillée).
 * Celles-là s'affichent ouvertes d'office : le 3 décembre, les portes 1 et 2 ; le 4, les portes 1 à 3 ; etc.
 * La porte 24 est dans ce cas à partir du 25.
 */
export const pastCount = (now: number) => DAYS.filter((day) => unlockTime(day + 1) <= now).length

export const formatDay = (day: number) => (day === 1 ? '1er décembre' : `${day} décembre`)

export function splitDuration(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000))
  return {
    days: Math.floor(total / 86400),
    hours: Math.floor((total % 86400) / 3600),
    minutes: Math.floor((total % 3600) / 60),
    seconds: total % 60,
  }
}

/** L'heure courante, rafraîchie à chaque changement de seconde. */
export function useNow(): number {
  const [now, setNow] = useState(getNow)

  useEffect(() => {
    let timer: number
    const schedule = () => {
      timer = window.setTimeout(() => {
        setNow(getNow())
        schedule()
      }, 1000 - (getNow() % 1000) + 5)
    }
    schedule()
    return () => window.clearTimeout(timer)
  }, [])

  return now
}
