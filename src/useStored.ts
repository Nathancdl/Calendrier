import { useCallback, useState } from 'react'
import { YEAR } from './config'
// Son import exécute aussi ?reset (en test), avant la première lecture ci-dessous.
import './useOpenedDoors'

const keyOf = (name: string) => `calendrier-avent-${YEAR}-${name}`

/** Oublie une valeur mémorisée. */
export function forget(name: string) {
  try {
    localStorage.removeItem(keyOf(name))
  } catch {
    // Stockage bloqué : rien à oublier.
  }
}

/** Une valeur mémorisée sur l'appareil, retrouvée si la page est rechargée. */
export function useStored<T>(name: string, initial: T) {
  const key = keyOf(name)
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw === null ? initial : (JSON.parse(raw) as T)
    } catch {
      return initial
    }
  })

  const store = useCallback(
    (next: T) => {
      setValue(next)
      try {
        localStorage.setItem(key, JSON.stringify(next))
      } catch {
        // Stockage bloqué : la page marche quand même, sans mémoire.
      }
    },
    [key],
  )

  return [value, store] as const
}
