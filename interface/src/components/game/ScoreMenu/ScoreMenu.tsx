'use client'

import { useRef } from 'react'

import { ScoreList } from '@/components/game/ScoreList/ScoreList'
import type { GameState } from '@/game/types'

import './ScoreMenu.scss'

/** Small screens: a button that opens the ranking in a panel on the side. */
export function ScoreMenu({ state }: { state: GameState }) {
  // A native dialog handles the focus, the Escape key and what is behind it.
  const dialog = useRef<HTMLDialogElement>(null)

  return (
    <div className="score-menu">
      <button
        type="button"
        className="score-menu__button"
        aria-label="Voir le classement"
        onClick={() => dialog.current?.showModal()}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      <dialog
        ref={dialog}
        className="score-menu__panel"
        aria-label="Classement"
        // The dialog itself is only touched outside of its content: on the backdrop.
        onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
      >
        <div className="score-menu__content">
          <header className="score-menu__header">
            <h2 className="score-menu__title">Classement</h2>
            <button
              type="button"
              className="score-menu__button"
              aria-label="Fermer"
              onClick={() => dialog.current?.close()}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </header>
          <ScoreList state={state} />
        </div>
      </dialog>
    </div>
  )
}
