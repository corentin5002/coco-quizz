'use client'

import { useState } from 'react'

import { ActionBar } from '@/components/game/ActionBar/ActionBar'
import { AnswerOption } from '@/components/game/AnswerOption/AnswerOption'
import { Countdown } from '@/components/game/Countdown/Countdown'
import { Button } from '@/components/ui/Button/Button'
import { displayOptions, toggleOption } from '@/game/displayOptions'
import { findYou, useLiveGame } from '@/game/GameContext'
import type { GameQuestionType, GameState, QuestionView } from '@/game/types'

import './Question.scss'

const INSTRUCTIONS: Record<GameQuestionType, string> = {
  single_choice: 'Une seule bonne réponse',
  multiple_choice: 'Plusieurs réponses possibles',
  ordering: "Touche les réponses dans l'ordre",
  would_you_rather: 'Pas de bonne réponse, juste ton avis',
}

type Props = { state: GameState; question: QuestionView }

/** One question, from its display to the reveal of the right answers. */
export function Question({ state, question }: Props) {
  const { status, send } = useLiveGame()
  // Shown at once, without waiting for the server. Back to the saved answer at each step.
  const [picked, setPicked] = useState<{ step: number; ids: string[] } | null>(null)
  const selection = picked?.step === state.step ? picked.ids : (question.your_answer ?? [])

  const you = findYou(state)
  const isRevealed = question.solution !== null
  const canAnswer = you.is_playing && !isRevealed && status === 'open'

  function pick(id: string) {
    const ids = toggleOption(question, selection, id)
    setPicked({ step: state.step, ids })
    // An unfinished order is not an answer yet: an empty list takes back the previous one.
    const isUnfinished =
      question.question_type === 'ordering' && ids.length < question.options.length
    send({ type: 'answer', step: state.step, option_ids: isUnfinished ? [] : ids })
  }

  return (
    <div className="game-screen">
      <main className="question">
        <p className="question__progress">
          Question {state.question_number} sur {state.question_count}
        </p>
        {state.seconds_left !== null && (
          <div className="question__countdown">
            <Countdown
              secondsLeft={state.seconds_left}
              duration={state.playlist?.timer_seconds ?? state.seconds_left}
            />
          </div>
        )}
        <h1 className="question__prompt">{question.prompt}</h1>

        {question.media?.kind === 'image' && (
          // Already resized by Payload, and the size is unknown here: next/image brings nothing.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            className="question__image"
            src={question.media.url}
            alt="Illustration de la question"
          />
        )}
        {question.media?.kind === 'audio' && (
          <audio className="question__audio" controls src={question.media.url} />
        )}

        <div className="question__options">
          <p className="question__instruction">{INSTRUCTIONS[question.question_type]}</p>
          {displayOptions(question, selection).map((option) => (
            <AnswerOption
              key={option.id}
              option={option}
              disabled={!canAnswer}
              onPick={() => pick(option.id)}
            />
          ))}
        </div>
      </main>

      <ActionBar hint={hintFor(state, question)}>
        {you.is_host && (
          <Button onClick={() => send({ type: 'advance', step: state.step })}>
            {nextLabel(state, question)}
          </Button>
        )}
      </ActionBar>
    </div>
  )
}

function hintFor(state: GameState, question: QuestionView): string {
  const you = findYou(state)
  const players = state.players.filter((player) => player.is_playing)

  if (question.solution !== null) {
    if (question.question_type === 'would_you_rather') {
      const count = players.filter((player) => player.has_answered).length
      return `${count} joueur${count > 1 ? 's ont' : ' a'} voté`
    }
    if (you.is_playing) {
      if (you.is_right) return 'Bien joué, +1 point !'
      return you.has_answered ? 'Raté, pas de point' : "Tu n'as pas répondu"
    }
    const rightCount = players.filter((player) => player.is_right).length
    return `${rightCount} sur ${players.length} ont trouvé`
  }

  if (you.is_host) {
    const expected = players.filter((player) => player.is_connected || player.has_answered)
    const answered = expected.filter((player) => player.has_answered).length
    return `${answered} réponse${answered > 1 ? 's' : ''} sur ${expected.length}`
  }
  return you.has_answered ? 'Réponse enregistrée, tu peux encore changer' : 'À toi de répondre'
}

function nextLabel(state: GameState, question: QuestionView): string {
  if (question.solution === null) {
    return question.question_type === 'would_you_rather'
      ? 'Révéler les votes'
      : 'Révéler la réponse'
  }
  return state.question_number === state.question_count
    ? 'Voir le résultat final'
    : 'Voir le classement'
}
