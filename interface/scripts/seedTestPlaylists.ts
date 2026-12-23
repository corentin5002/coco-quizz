/**
 * Test playlists, to play before writing real questions. Run with "npm run seed".
 * Existing questions and playlists are left alone, so it can be run again.
 */
import config from '@payload-config'
import { getPayload } from 'payload'

import type { Playlist } from '@/payload-types'
import { toEditorContent } from '@/utils/richText'

type QuestionData = {
  prompt: string
  questionType: 'quiz' | 'ordering' | 'would_you_rather'
  allowsMultiple?: boolean
  answers: { label: string; isCorrect?: boolean; detail?: string }[]
}
type PlaylistData = Pick<Playlist, 'title'> & { questions: QuestionData[] }

const quiz = (prompt: string, answers: [label: string, isCorrect?: true][]): QuestionData => ({
  prompt,
  questionType: 'quiz',
  allowsMultiple: answers.filter(([, isCorrect]) => isCorrect).length > 1,
  answers: answers.map(([label, isCorrect = false]) => ({ label, isCorrect })),
})

const wouldYouRather = (prompt: string, labels: string[]): QuestionData => ({
  prompt,
  questionType: 'would_you_rather',
  answers: labels.map((label) => ({ label })),
})

const testQuestions: QuestionData[] = [
  quiz("Quelle est la capitale de l'Australie ?", [
    ['Canberra', true],
    ['Melbourne'],
    ['Perth'],
    ['Sydney'],
  ]),
  wouldYouRather('Tu préfères fêter Noël…', ['À la plage', 'À la montagne']),
  quiz('Lesquels de ces animaux sont des mammifères ?', [
    ['Chauve-souris', true],
    ['Dauphin', true],
    ['Manchot'],
    ['Requin'],
  ]),
  quiz('En quelle année la tour Eiffel a-t-elle été inaugurée ?', [
    ['1789'],
    ['1889', true],
    ['1900'],
    ['1914'],
  ]),
  wouldYouRather('Tu préfères avoir…', ['Toujours trop chaud', 'Toujours trop froid']),
  quiz('Quelles planètes ont des anneaux ?', [
    ['Jupiter', true],
    ['Mars'],
    ['Saturne', true],
    ['Uranus', true],
  ]),
  quiz('Combien de cordes a un violon ?', [['4', true], ['5'], ['6']]),
]

const orderingQuestion: QuestionData = {
  prompt: 'Remets ces événements dans l’ordre chronologique',
  questionType: 'ordering',
  answers: [
    { label: 'Prise de la Bastille', detail: '1789' },
    { label: 'Inauguration de la tour Eiffel', detail: '1889' },
    { label: 'Premiers pas sur la Lune', detail: '1969' },
    { label: 'Chute du mur de Berlin', detail: '1989' },
  ],
}

const filmsQuestion: QuestionData = {
  prompt: 'Place ces films dans leur ordre de sortie, du plus ancien au plus récent',
  questionType: 'ordering',
  answers: [
    { label: 'Rocky', detail: '1976' },
    { label: 'Terminator', detail: '1984' },
    { label: 'Dirty Dancing', detail: '1987' },
    { label: 'Shutter Island', detail: '2010' },
    { label: 'Avengers', detail: '2012' },
    { label: 'Insaisissables (Now You See Me)', detail: '2013' },
    { label: 'Interstellar', detail: '2014' },
  ],
}

const playlists: PlaylistData[] = [
  { title: 'Collection de test', questions: testQuestions },
  {
    title: 'Démo des trois types de questions',
    questions: [testQuestions[2], testQuestions[1], orderingQuestion],
  },
  { title: "Démo : mettre dans l'ordre", questions: [filmsQuestion, orderingQuestion] },
]

const payload = await getPayload({ config })

async function findOrCreateQuestion(data: QuestionData): Promise<number> {
  const { docs } = await payload.find({
    collection: 'questions',
    where: { title: { equals: data.prompt } },
    limit: 1,
  })
  if (docs[0]) return docs[0].id
  const created = await payload.create({
    collection: 'questions',
    data: {
      ...data,
      prompt: toEditorContent(data.prompt),
      answers: data.answers.map((answer) => ({ ...answer, label: toEditorContent(answer.label) })),
    },
  })
  return created.id
}

for (const { questions, ...playlist } of playlists) {
  const { totalDocs } = await payload.count({
    collection: 'playlists',
    where: { title: { equals: playlist.title } },
  })
  if (totalDocs > 0) {
    console.log(`« ${playlist.title} » existe déjà.`)
    continue
  }
  const ids: number[] = []
  for (const question of questions) ids.push(await findOrCreateQuestion(question))
  await payload.create({
    collection: 'playlists',
    data: { ...playlist, timerSeconds: 60, questions: ids },
  })
  console.log(`« ${playlist.title} » créée.`)
}
process.exit(0)
