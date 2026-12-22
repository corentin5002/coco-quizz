import { describe, expect, it } from 'vitest'

import { displayOptions } from '@/game/displayOptions'
import { toGamePlaylist } from '@/game/toGamePlaylist'
import type { QuestionView } from '@/game/types'
import type { Media, Playlist, Question } from '@/payload-types'
import { validateAnswers } from '@/utils/validateAnswers'

const answers = (...correct: boolean[]) =>
  correct.map((isCorrect, index) => ({ label: String(index), isCorrect }))

const ordered = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    label: String(index),
    detail: String(1900 + index),
  }))

const validate = (questionType: string, value: unknown[]) =>
  validateAnswers(value as never, { data: { questionType } } as never)

const question = (data: Partial<Question>) =>
  ({ prompt: 'Question', questionType: 'quiz', ...data }) as Question

const playlist = (data: Partial<Playlist>) =>
  ({ id: 1, title: 'Playlist', timerSeconds: 60, ...data }) as Playlist

describe('validateAnswers', () => {
  it.each([
    ['quiz', answers(true, false), true],
    ['quiz', answers(true, true, false, false), true],
    ['quiz', answers(false, false), 'Coche au moins une bonne réponse.'],
    ['quiz', answers(true), 'Il faut au moins 2 réponses.'],
    ['quiz', answers(true, false, false, false, false), 'Il faut au maximum 4 réponses.'],
    ['would_you_rather', answers(false, false), true],
    ['ordering', ordered(7), true],
    ['ordering', ordered(8), 'Il faut au maximum 7 réponses.'],
    [
      'ordering',
      answers(false, false),
      'Indique la valeur de chaque réponse : elle est affichée à la révélation.',
    ],
  ])('%s %#', (questionType, value, expected) => {
    expect(validate(questionType, value)).toBe(expected)
  })
})

describe('toGamePlaylist', () => {
  it('tells the players whether one or several answers are expected', () => {
    const { questions } = toGamePlaylist(
      playlist({
        questions: [
          question({ answers: answers(true, false) }),
          question({ answers: answers(true, true) }),
        ],
      }),
    )
    expect(questions.map((q) => q.question_type)).toEqual(['single_choice', 'multiple_choice'])
  })

  it('ignores right answers ticked before the type was changed', () => {
    const { questions } = toGamePlaylist(
      playlist({
        questions: [question({ questionType: 'would_you_rather', answers: answers(true, false) })],
      }),
    )
    expect(questions[0].options.some((option) => option.is_correct)).toBe(false)
  })

  it('sends the address of the picture of an answer', () => {
    const image = { url: '/api/media/file/a.jpg', mimeType: 'image/jpeg' } as Media
    const { questions } = toGamePlaylist(
      playlist({ questions: [question({ answers: [{ label: 'a', image }, { label: 'b' }] })] }),
    )
    expect(questions[0].options.map((option) => option.image_url)).toEqual([image.url, null])
  })
})

describe('displayOptions', () => {
  const view = (data: Partial<QuestionView>): QuestionView => ({
    prompt: '',
    question_type: 'multiple_choice',
    media: null,
    options: ['a', 'b', 'c'].map((id) => ({
      id,
      label: id,
      image_url: null,
      detail: null,
      votes: null,
    })),
    your_answer: null,
    solution: null,
    ...data,
  })

  it('shows every right answer, and only the wrong ones that were picked', () => {
    const shown = displayOptions(view({ solution: ['a', 'b'] }), ['a', 'c'])
    expect(shown.map((o) => [o.verdict, o.isCelebrated])).toEqual([
      ['right', true],
      ['right', false],
      ['wrong', false],
    ])
    expect(displayOptions(view({ solution: ['a'] }), [])[1].verdict).toBeNull()
  })

  it('shows the order of the player, without ranks before the first move', () => {
    const ordering = view({ question_type: 'ordering' })
    expect(displayOptions(ordering, []).map((o) => [o.id, o.rank])).toEqual([
      ['a', null],
      ['b', null],
      ['c', null],
    ])
    expect(displayOptions(ordering, ['b', 'c', 'a']).map((o) => [o.id, o.rank])).toEqual([
      ['b', 1],
      ['c', 2],
      ['a', 3],
    ])
  })

  it('reveals an order in the expected order, and judges each place', () => {
    const shown = displayOptions(view({ question_type: 'ordering', solution: ['c', 'a', 'b'] }), [
      'c',
      'b',
      'a',
    ])
    expect(shown.map((o) => [o.id, o.verdict, o.isCelebrated, o.pickedRank])).toEqual([
      ['c', 'right', true, null],
      ['a', 'wrong', false, 3],
      ['b', 'wrong', false, 2],
    ])
  })
})
