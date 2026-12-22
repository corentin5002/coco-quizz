'use client'

import { ActionBar } from '@/components/game/ActionBar/ActionBar'
import { ScoreList } from '@/components/game/ScoreList/ScoreList'
import { ButtonLink } from '@/components/ui/Button/Button'
import type { GameState } from '@/game/types'

import './Ranking.scss'

/** End of the game. */
export function Ranking({ state }: { state: GameState }) {
  return (
    <div className="game-screen">
      <main className="ranking">
        <header>
          <p className="ranking__progress">Partie terminée</p>
          <h1 className="ranking__title">Résultat final</h1>
        </header>
        <ScoreList state={state} />
      </main>
      <ActionBar>
        <ButtonLink variant="secondary" href="/">
          Retour à l&apos;accueil
        </ButtonLink>
      </ActionBar>
    </div>
  )
}
