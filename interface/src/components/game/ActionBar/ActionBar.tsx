import type { ReactNode } from 'react'

import { useLiveGame } from '@/game/GameContext'

import './ActionBar.scss'

type Props = { hint?: string | null; children?: ReactNode }

/** Bottom bar of every game screen: a hint and the main action, always within thumb reach. */
export function ActionBar({ hint, children }: Props) {
  const { error } = useLiveGame()

  return (
    <div className="action-bar">
      {error && (
        <p className="action-bar__error" role="alert">
          {error}
        </p>
      )}
      {hint && (
        <p className="action-bar__hint" role="status">
          {hint}
        </p>
      )}
      {children}
    </div>
  )
}
