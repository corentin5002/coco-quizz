import 'server-only'

import type { GamePlaylist, GameSummary, PlayerSession } from '@/game/types'

const BASE_URL = process.env.GAME_SERVICE_URL || 'http://127.0.0.1:8090'

/** The message is in French, ready to be shown to the player. */
export class GameServiceError extends Error {
  constructor(
    message: string,
    readonly status: number | null = null,
  ) {
    super(message)
  }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(BASE_URL + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    })
  } catch {
    throw new GameServiceError('Le serveur de jeu ne répond pas. Réessaie dans un instant.')
  }
  if (response.status === 204) return undefined as T
  const content = await response.json().catch(() => null)
  if (response.ok) return content as T
  // Validation errors have a list of details, made for developers.
  const detail = typeof content?.detail === 'string' ? content.detail : 'Une erreur est survenue.'
  throw new GameServiceError(detail, response.status)
}

const gamePath = (code: string) => `/games/${encodeURIComponent(code)}`

export const gameService = {
  createGame: (hostName: string, hostPlays: boolean) =>
    call<PlayerSession>('POST', '/games', { host_name: hostName, host_plays: hostPlays }),

  /** Null when the game does not exist (anymore). */
  async getGame(code: string): Promise<GameSummary | null> {
    try {
      return await call<GameSummary>('GET', gamePath(code))
    } catch (error) {
      if (error instanceof GameServiceError && error.status === 404) return null
      throw error
    }
  },

  joinGame: (code: string, name: string) =>
    call<PlayerSession>('POST', `${gamePath(code)}/players`, { name }),

  choosePlaylist: (code: string, token: string, playlist: GamePlaylist) =>
    call<void>('PUT', `${gamePath(code)}/playlist`, { token, playlist }),
}
