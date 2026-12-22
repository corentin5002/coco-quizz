import type { GameMedia, GamePlaylist, GameQuestionType } from '@/game/types'
import type { Media, Playlist, Question } from '@/payload-types'

/** From what is written in the admin panel (depth 2) to what the game service expects. */
export function toGamePlaylist(playlist: Playlist): GamePlaylist {
  return {
    id: playlist.id,
    title: playlist.title,
    timer_seconds: timerSeconds(playlist),
    questions: playlist.questions
      .filter((question) => typeof question === 'object')
      .map((question) => ({
        prompt: question.prompt,
        question_type: gameQuestionType(question),
        media: gameMedia(question.media),
        options: question.answers.map((answer) => ({
          label: answer.label,
          // A box ticked before the type was changed must not count.
          is_correct: question.questionType === 'quiz' && Boolean(answer.isCorrect),
          detail: answer.detail || null,
        })),
      })),
  }
}

/** Null in manual mode. */
export function timerSeconds({
  isTimed,
  timerSeconds,
}: Pick<Playlist, 'isTimed' | 'timerSeconds'>): number | null {
  return isTimed && timerSeconds ? timerSeconds : null
}

/** Players are told whether one or several answers are expected. */
function gameQuestionType({ questionType, answers }: Question): GameQuestionType {
  if (questionType !== 'quiz') return questionType
  const rightCount = answers.filter((answer) => answer.isCorrect).length
  return rightCount > 1 ? 'multiple_choice' : 'single_choice'
}

function gameMedia(media: number | Media | null | undefined): GameMedia | null {
  if (typeof media !== 'object' || !media?.url) return null
  return { kind: media.mimeType?.startsWith('audio/') ? 'audio' : 'image', url: media.url }
}
