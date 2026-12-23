import type { ArrayFieldValidation } from 'payload'

import { MAX_ANSWERS, MAX_ORDERED_ANSWERS, MIN_ANSWERS } from '@/utils/questionTypes'

type Answer = { isCorrect?: boolean | null; detail?: string | null }

/** Same rules as GameQuestion.validate() in back/app/game/engine.py, checked while typing. */
export const validateAnswers: ArrayFieldValidation = (value, { data }) => {
  const answers = (Array.isArray(value) ? value : []) as Answer[]
  const { questionType, allowsMultiple } = data as {
    questionType?: string
    allowsMultiple?: boolean | null
  }
  const max = questionType === 'ordering' ? MAX_ORDERED_ANSWERS : MAX_ANSWERS

  if (answers.length < MIN_ANSWERS) return `Il faut au moins ${MIN_ANSWERS} réponses.`
  if (answers.length > max) return `Il faut au maximum ${max} réponses.`
  if (questionType === 'quiz') {
    const rightCount = answers.filter((answer) => answer.isCorrect).length
    if (rightCount === 0) return 'Coche au moins une bonne réponse.'
    if (rightCount > 1 && !allowsMultiple) {
      return 'Active « Plusieurs réponses possibles », ou ne coche qu’une seule bonne réponse.'
    }
  }
  if (questionType === 'ordering' && !answers.every((answer) => answer.detail?.trim())) {
    return 'Indique la valeur de chaque réponse : elle est affichée à la révélation.'
  }
  return true
}
