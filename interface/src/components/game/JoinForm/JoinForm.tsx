'use client'

import { type FormEvent, useState, useTransition } from 'react'

import { joinGame } from '@/actions/game'
import { Button } from '@/components/ui/Button/Button'
import { TextInput } from '@/components/ui/TextInput/TextInput'
import { saveToken } from '@/game/sessionStore'
import type { GameSummary } from '@/game/types'
import { UNREACHABLE } from '@/utils/messages'

import './JoinForm.scss'

export function JoinForm({ game }: { game: GameSummary }) {
  const [error, setError] = useState<string | null>(null)
  const [isJoining, startJoining] = useTransition()

  function join(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const name = String(new FormData(event.currentTarget).get('name'))
    startJoining(async () => {
      setError(null)
      const result = await joinGame({ code: game.code, name }).catch(() => UNREACHABLE)
      if (!result.ok) return setError(result.error)
      // The page listens to the token: it leaves this form by itself.
      saveToken(game.code, result.data.token)
    })
  }

  return (
    <main className="join-form">
      <h1 className="join-form__title">{game.host_name} t&apos;invite à jouer</h1>

      <form className="join-form__form" onSubmit={join}>
        <label className="join-form__label" htmlFor="player-name">
          Ton pseudo
        </label>
        <TextInput
          id="player-name"
          name="name"
          autoComplete="nickname"
          maxLength={20}
          pattern=".*\S.*"
          required
        />
        {error && (
          <p className="join-form__error" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" disabled={isJoining}>
          Rejoindre la partie
        </Button>
      </form>
    </main>
  )
}
