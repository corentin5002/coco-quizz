'use client'

import { useState } from 'react'

import { Switch } from '@/components/ui/Switch/Switch'
import { TextInput } from '@/components/ui/TextInput/TextInput'
import { useLiveGame } from '@/game/GameContext'
import type { GameState } from '@/game/types'

import './TimerSettings.scss'

const MIN_SECONDS = 5
const MAX_SECONDS = 600

/** Lets the host play with or without timer, and change its duration. */
export function TimerSettings({ timer }: { timer: GameState['timer'] }) {
  const { send } = useLiveGame()
  // What is being typed, which can be invalid for a moment (« 1 » before « 15 »).
  const [draft, setDraft] = useState<string | null>(null)

  function changeSeconds(value: string) {
    setDraft(value)
    const seconds = Number(value)
    if (Number.isInteger(seconds) && seconds >= MIN_SECONDS && seconds <= MAX_SECONDS) {
      send({ type: 'timer', is_timed: timer.is_timed, seconds })
    }
  }

  return (
    <div className="timer-settings">
      <Switch
        label="Minuteur"
        checked={timer.is_timed}
        onChange={(isTimed) => send({ type: 'timer', is_timed: isTimed, seconds: timer.seconds })}
      />
      <label className="timer-settings__duration">
        <span className="visually-hidden">Durée par question</span>
        <TextInput
          type="number"
          inputMode="numeric"
          min={MIN_SECONDS}
          max={MAX_SECONDS}
          disabled={!timer.is_timed}
          value={draft ?? timer.seconds}
          onChange={(event) => changeSeconds(event.target.value)}
          onBlur={() => setDraft(null)}
        />
        <span aria-hidden="true">s</span>
      </label>
    </div>
  )
}
