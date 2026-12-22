import type { QuestionView } from '@/game/types'

export type DisplayedOption = {
  id: string
  label: string
  detail: string | null
  isSelected: boolean
  /** Position in an « ordering » question. */
  rank: number | null
  /** Set on reveal only. */
  verdict: 'right' | 'wrong' | null
  /** Result of a vote, on reveal only. */
  result: { votes: number; percent: number } | null
  /** The player found this right answer. */
  isCelebrated: boolean
}

/** What each answer looks like, from the question and what the player picked. */
export function displayOptions(
  { options, solution, question_type }: QuestionView,
  selection: string[],
): DisplayedOption[] {
  if (question_type === 'ordering') {
    if (!solution) {
      return options.map((option) => {
        const index = selection.indexOf(option.id)
        return plain(option, index >= 0, index >= 0 ? index + 1 : null)
      })
    }
    // Revealed in the expected order, green where the player had the right one.
    const isAllRight = solution.every((id, index) => selection[index] === id)
    return solution.map((id, index) => ({
      ...plain(
        options.find((option) => option.id === id)!,
        false,
        index + 1,
      ),
      verdict: selection.length > 0 && selection[index] !== id ? 'wrong' : 'right',
      isCelebrated: isAllRight,
    }))
  }

  if (question_type === 'would_you_rather') {
    const total = options.reduce((sum, option) => sum + (option.votes ?? 0), 0)
    return options.map((option) => ({
      ...plain(option, selection.includes(option.id)),
      result:
        option.votes === null
          ? null
          : { votes: option.votes, percent: Math.round((option.votes / (total || 1)) * 100) },
    }))
  }

  return options.map((option) => {
    const isSelected = selection.includes(option.id)
    const isRight = solution?.includes(option.id) ?? false
    return {
      ...plain(option, isSelected),
      verdict: isRight ? 'right' : solution && isSelected ? 'wrong' : null,
      isCelebrated: isRight && isSelected,
    }
  })
}

function plain(
  { id, label, detail }: QuestionView['options'][number],
  isSelected: boolean,
  rank: number | null = null,
): DisplayedOption {
  return { id, label, detail, isSelected, rank, verdict: null, result: null, isCelebrated: false }
}

/** The new selection after a touch on an answer. */
export function toggleOption(
  { question_type }: QuestionView,
  selection: string[],
  id: string,
): string[] {
  if (question_type === 'single_choice' || question_type === 'would_you_rather') return [id]
  return selection.includes(id) ? selection.filter((other) => other !== id) : [...selection, id]
}
