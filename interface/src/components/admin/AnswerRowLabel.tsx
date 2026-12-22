'use client'

import { useFormFields, useRowLabel } from '@payloadcms/ui'

type Answer = { label?: string; isCorrect?: boolean }

/** Title of an answer when its row is folded. */
export function AnswerRowLabel() {
  const { data, rowNumber = 0 } = useRowLabel<Answer>()
  const isQuiz = useFormFields(([fields]) => fields.questionType?.value === 'quiz')

  return (
    <span>
      {data.label || `Réponse ${rowNumber + 1}`}
      {isQuiz && data.isCorrect ? ' ✓' : ''}
    </span>
  )
}
