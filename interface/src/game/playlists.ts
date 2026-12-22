import 'server-only'

import config from '@payload-config'
import { getPayload } from 'payload'

import { toGamePlaylist } from '@/game/toGamePlaylist'
import type { GamePlaylist } from '@/game/types'

export type PlaylistSummary = {
  id: number
  title: string
  questionCount: number
  timerSeconds: number
}

/** Nothing here gives away a question: this list is sent to the browser. */
export async function listPlaylists(): Promise<PlaylistSummary[]> {
  const payload = await getPayload({ config })
  const { docs } = await payload.find({
    collection: 'playlists',
    depth: 0,
    pagination: false,
    sort: 'title',
  })
  return docs.map((playlist) => ({
    id: playlist.id,
    title: playlist.title,
    questionCount: playlist.questions.length,
    timerSeconds: playlist.timerSeconds,
  }))
}

export async function loadGamePlaylist(id: number): Promise<GamePlaylist | null> {
  const payload = await getPayload({ config })
  const playlist = await payload.findByID({
    collection: 'playlists',
    id,
    depth: 2,
    disableErrors: true,
  })
  return playlist && toGamePlaylist(playlist)
}
