import { useSyncExternalStore } from 'react'

const PREFIX = 'quizz.token.'
const memory = new Map<string, string>()
const listeners = new Set<() => void>()

/**
 * Player tokens by game code: they let a player come back after a refresh or a phone lock.
 * Storage can be unavailable (private browsing): the game still works, without coming back.
 */
export function getToken(code: string): string | null {
  try {
    return localStorage.getItem(PREFIX + code) ?? memory.get(code) ?? null
  } catch {
    return memory.get(code) ?? null
  }
}

export function saveToken(code: string, token: string): void {
  memory.set(code, token)
  try {
    localStorage.setItem(PREFIX + code, token)
  } catch {
    // Kept in memory only.
  }
  listeners.forEach((listener) => listener())
}

export function removeToken(code: string): void {
  memory.delete(code)
  try {
    localStorage.removeItem(PREFIX + code)
  } catch {
    // Nothing was stored.
  }
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Undefined while the page is rendered by the server, which does not know the player. */
export function useToken(code: string): string | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => getToken(code),
    () => undefined,
  )
}
