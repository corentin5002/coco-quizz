'use client'

import { ActionBar } from '@/components/game/ActionBar/ActionBar'
import { Button, ButtonLink } from '@/components/ui/Button/Button'
import { findYou, useLiveGame } from '@/game/GameContext'
import type { GameState } from '@/game/types'

import './Ranking.scss'

/** Scores, between two questions and at the end of the game. */
export function Ranking({ state }: { state: GameState }) {
  const { send } = useLiveGame()
  const you = findYou(state)
  const isFinal = state.phase === 'finished'
  // A game master has no rank.
  const ranked = state.players
    .filter((player) => player.rank !== null)
    .sort((a, b) => a.rank! - b.rank!)

  return (
    <div className="game-screen">
      <main className="ranking">
        <header>
          <p className="ranking__progress">
            {isFinal
              ? 'Partie terminée'
              : `Après la question ${state.question_number} sur ${state.question_count}`}
          </p>
          <h1 className="ranking__title">{isFinal ? 'Résultat final' : 'Classement'}</h1>
        </header>

        <ol className="ranking__players">
          {ranked.map((player) => (
            <li
              key={player.id}
              className={`ranking__player${player.id === you.id ? ' ranking__player--you' : ''}`}
            >
              <span className={`ranking__rank${player.rank === 1 ? ' ranking__rank--first' : ''}`}>
                {player.rank}
              </span>
              <span className="ranking__name">
                {player.name}
                {player.id === you.id && <span className="ranking__you"> (toi)</span>}
              </span>
              <span className="ranking__score">
                {player.score} pt{player.score > 1 ? 's' : ''}
              </span>
            </li>
          ))}
        </ol>
      </main>

      {isFinal ? (
        <ActionBar>
          <ButtonLink variant="secondary" href="/">
            Retour à l&apos;accueil
          </ButtonLink>
        </ActionBar>
      ) : (
        <ActionBar hint={you.is_host ? null : "L'hôte va passer à la question suivante"}>
          {you.is_host && (
            <Button onClick={() => send({ type: 'advance', step: state.step })}>
              Question suivante
            </Button>
          )}
        </ActionBar>
      )}
    </div>
  )
}
