'use client'

import { useRouter } from 'next/navigation'
import { type FormEvent, useState, useTransition } from 'react'

import { createGame } from '@/actions/game'
import { Button } from '@/components/ui/Button/Button'
import { type Choice, ChoiceList } from '@/components/ui/ChoiceList/ChoiceList'
import { TextInput } from '@/components/ui/TextInput/TextInput'
import { saveToken } from '@/game/sessionStore'
import { UNREACHABLE } from '@/utils/messages'

import './Hub.scss'

const ROLES: Choice<boolean>[] = [
  { value: true, label: 'Je joue aussi', hint: 'Tu réponds et tu fais avancer la partie.' },
  { value: false, label: 'Maître du jeu', hint: 'Tu ne réponds pas, tu révèles les réponses.' },
]

export function Hub() {
  const router = useRouter()
  const [hostPlays, setHostPlays] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isCreating, startCreating] = useTransition()

  function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const hostName = String(new FormData(event.currentTarget).get('hostName'))
    startCreating(async () => {
      setError(null)
      const result = await createGame({ hostName, hostPlays }).catch(() => UNREACHABLE)
      if (!result.ok) return setError(result.error)
      saveToken(result.data.code, result.data.token)
      router.push(`/partie/${result.data.code}`)
    })
  }

  return (
    <main className="hub">
      <header>
        <h1 className="hub__title">COCO-QUIZZ</h1>
        <p className="hub__intro">Crée une partie, envoie le lien, et c&apos;est parti.</p>
      </header>

      <form className="hub__form" onSubmit={create}>
        <div className="hub__field">
          <label className="hub__label" htmlFor="host-name">
            Ton pseudo
          </label>
          <TextInput
            id="host-name"
            name="hostName"
            autoComplete="nickname"
            maxLength={20}
            pattern=".*\S.*"
            required
          />
        </div>

        <ChoiceList legend="Ton rôle" choices={ROLES} value={hostPlays} onChange={setHostPlays} />

        {error && (
          <p className="hub__error" role="alert">
            {error}
          </p>
        )}
        <Button type="submit" disabled={isCreating}>
          Créer une partie
        </Button>
      </form>
    </main>
  )
}
