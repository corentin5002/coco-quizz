'use client'

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react'

import { type ConnectionSnapshot, GameConnection, INITIAL_SNAPSHOT } from '@/game/GameConnection'
import type { GameCommand, GameState, PlayerView } from '@/game/types'

export type LiveGame = ConnectionSnapshot & {
  token: string
  send: (command: GameCommand) => void
  setError: (error: string | null) => void
}

const GameContext = createContext<LiveGame | null>(null)
export const GameProvider = GameContext.Provider

/** Opens the connection with the component and closes it with it. */
export function useGameConnection(code: string, token: string): LiveGame {
  const [connection] = useState(() => new GameConnection(code, token))
  useEffect(() => {
    connection.open()
    return () => connection.close()
  }, [connection])
  const snapshot = useSyncExternalStore(
    connection.subscribe,
    connection.getSnapshot,
    () => INITIAL_SNAPSHOT,
  )
  return { ...snapshot, token, send: connection.send, setError: connection.setError }
}

export function useLiveGame(): LiveGame {
  const game = useContext(GameContext)
  if (!game) throw new Error('useLiveGame must be used inside <GameProvider>')
  return game
}

export function findYou({ players, your_id }: GameState): PlayerView {
  return players.find((player) => player.id === your_id)!
}
