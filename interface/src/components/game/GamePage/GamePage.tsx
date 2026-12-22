'use client'

import { useRouter } from 'next/navigation'
import { type ReactNode, useEffect } from 'react'

import { JoinForm } from '@/components/game/JoinForm/JoinForm'
import { Lobby } from '@/components/game/Lobby/Lobby'
import { Question } from '@/components/game/Question/Question'
import { Ranking } from '@/components/game/Ranking/Ranking'
import { Button, ButtonLink } from '@/components/ui/Button/Button'
import { GameProvider, useGameConnection } from '@/game/GameContext'
import type { PlaylistSummary } from '@/game/playlists'
import { removeToken, useToken } from '@/game/sessionStore'
import type { GameSummary } from '@/game/types'

import './GamePage.scss'

type Props = {
  code: string
  /** Null when the game does not exist, undefined when the game service is down. */
  game: GameSummary | null | undefined
  playlists: PlaylistSummary[]
}

/** Everything that happens at the shared link: joining, waiting in the lobby, then playing. */
export function GamePage({ code, game, playlists }: Props) {
  const router = useRouter()
  const token = useToken(code)

  if (token === undefined) return <Message>Connexion…</Message>
  if (token) return <LiveGame key={token} code={code} token={token} playlists={playlists} />
  if (game) return <JoinForm game={game} />
  return (
    <Message
      actions={
        <>
          {game === undefined && <Button onClick={() => router.refresh()}>Réessayer</Button>}
          <ButtonLink variant="secondary" href="/">
            Retour à l&apos;accueil
          </ButtonLink>
        </>
      }
    >
      {game === null
        ? "Cette partie n'existe pas ou n'existe plus."
        : 'Le serveur de jeu ne répond pas. Réessaie dans un instant.'}
    </Message>
  )
}

function LiveGame({
  code,
  token,
  playlists,
}: {
  code: string
  token: string
  playlists: PlaylistSummary[]
}) {
  const router = useRouter()
  const live = useGameConnection(code, token)
  const { state, status } = live

  useEffect(() => {
    if (status !== 'rejected') return
    // Back to the invitation, or to « Cette partie n'existe plus » if the game is gone.
    router.refresh()
    removeToken(code)
  }, [status, code, router])

  // The reveal happens on the same screen as its question.
  const screen =
    state && `${state.phase === 'reveal' ? 'question' : state.phase}-${state.question_number}`
  useEffect(() => {
    // Braces on purpose: recent browsers return a promise here, which React would call as a cleanup.
    window.scrollTo(0, 0)
  }, [screen])

  if (!state) {
    return (
      <Message>
        {status === 'lost' ? 'Le serveur ne répond pas, on réessaie…' : 'Connexion…'}
      </Message>
    )
  }
  return (
    <GameProvider value={live}>
      {status === 'lost' && (
        <p className="game-offline" role="status">
          Connexion perdue, on te reconnecte…
        </p>
      )}
      {state.phase === 'lobby' ? (
        <Lobby state={state} playlists={playlists} />
      ) : state.question ? (
        <Question state={state} question={state.question} />
      ) : (
        <Ranking state={state} />
      )}
    </GameProvider>
  )
}

function Message({ children, actions }: { children: ReactNode; actions?: ReactNode }) {
  return (
    <main className="game-message">
      <p role="status">{children}</p>
      {actions}
    </main>
  )
}
