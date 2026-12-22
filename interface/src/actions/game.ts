'use server'

import { z } from 'zod'

import { gameService, GameServiceError } from '@/game/gameService'
import { loadGamePlaylist } from '@/game/playlists'
import type { PlayerSession } from '@/game/types'

export type ActionResult<T> = { ok: true; data: T } | { ok: false; error: string }

const playerName = z
  .string()
  .trim()
  .min(1, 'Choisis un pseudo.')
  .max(20, 'Ton pseudo est trop long (20 caractères maximum).')
const gameCode = z.string().regex(/^[A-Za-z]{4}$/, "Cette partie n'existe pas.")

const createGameInput = z.object({ hostName: playerName, hostPlays: z.boolean() })
const joinGameInput = z.object({ code: gameCode, name: playerName })
const choosePlaylistInput = z.object({
  code: gameCode,
  token: z.string().max(100),
  playlistId: z.number().int().positive(),
})

/** Validates what the browser sent, then turns the expected errors into a message to display. */
async function run<Input, T>(
  schema: z.ZodType<Input>,
  input: unknown,
  action: (input: Input) => Promise<T>,
): Promise<ActionResult<T>> {
  const parsed = schema.safeParse(input)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message }
  try {
    return { ok: true, data: await action(parsed.data) }
  } catch (error) {
    if (error instanceof GameServiceError) return { ok: false, error: error.message }
    throw error
  }
}

export async function createGame(
  input: z.input<typeof createGameInput>,
): Promise<ActionResult<PlayerSession>> {
  return run(createGameInput, input, ({ hostName, hostPlays }) =>
    gameService.createGame(hostName, hostPlays),
  )
}

export async function joinGame(
  input: z.input<typeof joinGameInput>,
): Promise<ActionResult<PlayerSession>> {
  return run(joinGameInput, input, ({ code, name }) => gameService.joinGame(code, name))
}

/** The new state of the lobby comes back through the socket, for everyone. */
export async function choosePlaylist(
  input: z.input<typeof choosePlaylistInput>,
): Promise<ActionResult<null>> {
  return run(choosePlaylistInput, input, async ({ code, token, playlistId }) => {
    const playlist = await loadGamePlaylist(playlistId)
    if (!playlist) throw new GameServiceError("Cette collection n'existe plus.")
    await gameService.choosePlaylist(code, token, playlist)
    return null
  })
}
