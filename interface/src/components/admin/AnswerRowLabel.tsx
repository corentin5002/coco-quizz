'use client'

import { useFormFields, useRowLabel } from '@payloadcms/ui'

import { type EditorContent, plainText, toRichText } from '@/utils/richText'

type Answer = { label?: EditorContent; isCorrect?: boolean }

/** Title of an answer when its row is folded. */
export function AnswerRowLabel() {
  const { data, rowNumber = 0 } = useRowLabel<Answer>()
  const isQuiz = useFormFields(([fields]) => fields.questionType?.value === 'quiz')

  return (
    <span>
      {plainText(toRichText(data.label)) || `Réponse ${rowNumber + 1}`}
      {isQuiz && data.isCorrect ? ' ✓' : ''}
    </span>
  )
}
