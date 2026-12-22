import { findYou } from '@/game/GameContext'
import type { GameState } from '@/game/types'

import './ScoreList.scss'

/** Current ranking. A game master has no rank, so is not in it. */
export function ScoreList({ state }: { state: GameState }) {
  const you = findYou(state)
  const ranked = state.players
    .filter((player) => player.rank !== null)
    .sort((a, b) => a.rank! - b.rank!)

  return (
    <ol className="score-list">
      {ranked.map((player) => (
        <li
          key={player.id}
          className={`score-list__player${player.id === you.id ? ' score-list__player--you' : ''}`}
        >
          <span
            className={`score-list__rank${player.rank === 1 ? ' score-list__rank--first' : ''}`}
          >
            {player.rank}
          </span>
          <span className="score-list__name">
            {player.name}
            {player.id === you.id && <span className="score-list__you"> (toi)</span>}
          </span>
          <span className="score-list__score">
            {player.score} pt{player.score > 1 ? 's' : ''}
          </span>
        </li>
      ))}
    </ol>
  )
}
