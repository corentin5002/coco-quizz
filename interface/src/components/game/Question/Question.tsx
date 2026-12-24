'use client'

import { useState } from 'react'

import { ActionBar } from '@/components/game/ActionBar/ActionBar'
import { AnswerOption } from '@/components/game/AnswerOption/AnswerOption'
import { Countdown } from '@/components/game/Countdown/Countdown'
import { OrderingList } from '@/components/game/OrderingList/OrderingList'
import { ScoreList } from '@/components/game/ScoreList/ScoreList'
import { ScoreMenu } from '@/components/game/ScoreMenu/ScoreMenu'
import { Button } from '@/components/ui/Button/Button'
import { RichText } from '@/components/ui/RichText/RichText'
import { displayOptions, toggleOption } from '@/game/displayOptions'
import { findYou, useLiveGame } from '@/game/GameContext'
import type { GameQuestionType, GameState, QuestionView } from '@/game/types'

import './Question.scss'

const INSTRUCTIONS: Record<GameQuestionType, string> = {
  single_choice: 'Une seule bonne réponse',
  multiple_choice: 'Plusieurs réponses possibles. Une erreur annule une bonne réponse.',
  ordering: 'Fais glisser les réponses dans le bon ordre : la première en haut, la dernière en bas',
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

  function answer(ids: string[]) {
    setPicked({ step: state.step, ids })
    send({ type: 'answer', step: state.step, option_ids: ids })
  }

  const options = displayOptions(question, selection)
  const isOrdering = question.question_type === 'ordering'
  const isCards = !isOrdering && options.some((option) => option.imageUrl)

  return (
    <div className="question-layout">
      <div className="game-screen">
        <main className="question">
          <header className="question__header">
            <div className="question__status">
              <p className="question__progress">
                Question {state.question_number} sur {state.question_count}
              </p>
              {/* The key closes the panel when the next question comes. */}
              <ScoreMenu key={state.question_number} state={state} />
            </div>
            {state.seconds_left !== null && (
              <Countdown secondsLeft={state.seconds_left} duration={state.timer.seconds} />
            )}
          </header>
          <h1 className="question__prompt">
            <RichText value={question.prompt} />
          </h1>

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

          <p className="question__instruction">{INSTRUCTIONS[question.question_type]}</p>
          <div className={isOrdering ? 'question__ordering' : undefined}>
            {isOrdering && canAnswer ? (
              <OrderingList options={options} onReorder={answer} />
            ) : (
              <div className={`question__options${isCards ? ' question__options--cards' : ''}`}>
                {options.map((option) => (
                  <AnswerOption
                    key={option.id}
                    option={option}
                    isCard={isCards}
                    disabled={!canAnswer}
                    onPick={() => answer(toggleOption(question, selection, option.id))}
                  />
                ))}
              </div>
            )}
          </div>

          {question.answer_description && (
            <p className="question__answer-description">
              <RichText value={question.answer_description} />
            </p>
          )}
        </main>

        <ActionBar hint={hintFor(state, question)}>
          {you.is_host && (
            <Button onClick={() => send({ type: 'advance', step: state.step })}>
              {nextLabel(state, question)}
            </Button>
          )}
        </ActionBar>
      </div>

      <aside className="question-layout__scores">
        <h2 className="question-layout__title">Classement</h2>
        <ScoreList state={state} />
      </aside>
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
      if (you.gained) return `Bien joué, +${you.gained} points !`
      return you.has_answered ? 'Raté, pas de point' : "Tu n'as pas répondu"
    }
    const count = players.filter((player) => player.gained).length
    return `${count} joueur${count > 1 ? 's' : ''} sur ${players.length} ${count > 1 ? 'ont' : 'a'} marqué des points`
  }

  if (you.is_host) {
    const expected = players.filter((player) => player.is_connected || player.has_answered)
    const answered = expected.filter((player) => player.has_answered).length
    if (question.question_type === 'ordering') {
      // Each move is saved: the host must not take the first one for a final answer.
      return `${answered} sur ${expected.length} ${answered > 1 ? 'ont' : 'a'} commencé à ranger`
    }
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
    : 'Question suivante'
}
