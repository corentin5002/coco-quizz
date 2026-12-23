import { describe, expect, it } from 'vitest'

import { displayOptions } from '@/game/displayOptions'
import { toGamePlaylist } from '@/game/toGamePlaylist'
import type { QuestionView } from '@/game/types'
import type { Media, Playlist, Question } from '@/payload-types'
import { fillQuestionTitle } from '@/hooks/fillQuestionTitle'
import { type EditorContent, plainText, toEditorContent, toRichText } from '@/utils/richText'
import { validateAnswers } from '@/utils/validateAnswers'
import { validateRichText } from '@/utils/validateRichText'

const answers = (...correct: boolean[]) =>
  correct.map((isCorrect, index) => ({ label: toEditorContent(String(index)), isCorrect }))

const ordered = (count: number) =>
  Array.from({ length: count }, (_, index) => ({
    label: toEditorContent(String(index)),
    detail: String(1900 + index),
  }))

const validate = (questionType: string, value: unknown[], allowsMultiple = false) =>
  validateAnswers(value as never, { data: { questionType, allowsMultiple } } as never)

const question = (data: Partial<Question>) =>
  ({ prompt: toEditorContent('Question'), questionType: 'quiz', ...data }) as Question

const playlist = (data: Partial<Playlist>) =>
  ({ id: 1, title: 'Playlist', timerSeconds: 60, ...data }) as Playlist

describe('validateAnswers', () => {
  it.each([
    ['quiz', answers(true, false), true],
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

  it('needs the option to be on for several right answers, not for a single one', () => {
    expect(validate('quiz', answers(true, true), true)).toBe(true)
    expect(validate('quiz', answers(true, false), true)).toBe(true)
    expect(validate('quiz', answers(true, true))).toMatch('Plusieurs réponses possibles')
  })
})

describe('rich text', () => {
  const text = (value: string, format = 0) => ({ type: 'text', version: 1, text: value, format })
  const content = (...paragraphs: object[][]) =>
    ({
      root: { children: paragraphs.map((children) => ({ type: 'paragraph', children })) },
    }) as unknown as EditorContent

  it('keeps bold, italic, line breaks and ™', () => {
    const value = content(
      [text('Le '), text('gras', 1), text(' et ', 2), text('les deux', 3)],
      [text('Lego&trade;'), { type: 'linebreak' }, text('Duplo™')],
      [],
    )
    const richText = toRichText(value)
    expect(plainText(richText)).toBe('Le gras et les deux\nLego™\nDuplo™')
    expect(richText.slice(0, 4).map((s) => [s.bold, s.italic])).toEqual([
      [false, false],
      [true, false],
      [false, true],
      [true, true],
    ])
  })

  it('checks the length, and refuses a blank text only when it is required', () => {
    const check = (value: unknown, required: boolean) =>
      validateRichText(5)(value as never, { required } as never)
    expect(check(toEditorContent('12345'), true)).toBe(true)
    expect(check(toEditorContent('123456'), true)).toBe('5 caractères maximum (6 actuellement).')
    expect(check(toEditorContent(' '), true)).toBe('Ce champ est obligatoire.')
    expect(check(null, false)).toBe(true)
  })

  it('names a question after its text', () => {
    const data = { prompt: content([text('Combien font ')], [text('4 et 4 ?', 1)]) }
    expect(fillQuestionTitle({ data } as never)).toMatchObject({ title: 'Combien font 4 et 4 ?' })
  })
})

describe('toGamePlaylist', () => {
  it('lets the author decide whether several answers can be picked', () => {
    const { questions } = toGamePlaylist(
      playlist({
        questions: [
          question({ answers: answers(true, false) }),
          question({ answers: answers(true, false), allowsMultiple: true }),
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
      playlist({
        questions: [
          question({
            answers: [{ label: toEditorContent('a'), image }, { label: toEditorContent('b') }],
          }),
        ],
      }),
    )
    expect(questions[0].options.map((option) => option.image_url)).toEqual([image.url, null])
  })

  it('sends the description of the answer, or null when it is blank', () => {
    const descriptions = [toEditorContent('8 !'), toEditorContent(' \n'), null, undefined]
    const { questions } = toGamePlaylist(
      playlist({
        questions: descriptions.map((answerDescription) =>
          question({ answers: answers(true, false), answerDescription }),
        ),
      }),
    )
    expect(questions.map((q) => q.answer_description)).toEqual([
      [{ text: '8 !', bold: false, italic: false }],
      null,
      null,
      null,
    ])
  })
})

describe('displayOptions', () => {
  const view = (data: Partial<QuestionView>): QuestionView => ({
    prompt: [],
    question_type: 'multiple_choice',
    media: null,
    options: ['a', 'b', 'c'].map((id) => ({
      id,
      label: [{ text: id, bold: false, italic: false }],
      image_url: null,
      detail: null,
      votes: null,
    })),
    your_answer: null,
    solution: null,
    answer_description: null,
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
