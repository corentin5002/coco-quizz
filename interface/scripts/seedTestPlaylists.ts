/**
 * Test playlists, to play before writing real questions. Run with "npm run seed".
 * Existing questions and playlists are left alone, so it can be run again.
 */
import config from '@payload-config'
import { getPayload } from 'payload'

import type { Playlist, Question } from '@/payload-types'

type QuestionData = Pick<Question, 'prompt' | 'questionType' | 'answers'>
type PlaylistData = Pick<Playlist, 'title' | 'isTimed'> & { questions: QuestionData[] }

const quiz = (prompt: string, answers: [label: string, isCorrect?: true][]): QuestionData => ({
  prompt,
  questionType: 'quiz',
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

const playlists: PlaylistData[] = [
  { title: 'Collection de test', isTimed: false, questions: testQuestions },
  { title: 'Collection de test avec timer', isTimed: true, questions: testQuestions },
  {
    title: 'Démo des trois types de questions',
    isTimed: false,
    questions: [testQuestions[2], testQuestions[1], orderingQuestion],
  },
]

const payload = await getPayload({ config })

async function findOrCreateQuestion(data: QuestionData): Promise<number> {
  const { docs } = await payload.find({
    collection: 'questions',
    where: { prompt: { equals: data.prompt } },
    limit: 1,
  })
  return (docs[0] ?? (await payload.create({ collection: 'questions', data }))).id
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
