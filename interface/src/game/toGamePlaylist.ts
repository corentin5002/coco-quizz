import type { GameMedia, GamePlaylist, GameQuestionType, RichText } from '@/game/types'
import type { Media, Playlist, Question } from '@/payload-types'
import { toRichText } from '@/utils/richText'

/** From what is written in the admin panel (depth 2) to what the game service expects. */
export function toGamePlaylist(playlist: Playlist): GamePlaylist {
  return {
    id: playlist.id,
    title: playlist.title,
    timer_seconds: playlist.timerSeconds,
    questions: playlist.questions
      .filter((question) => typeof question === 'object')
      .map((question) => ({
        prompt: toRichText(question.prompt),
        question_type: gameQuestionType(question),
        media: gameMedia(question.media),
        options: question.answers.map((answer) => ({
          label: toRichText(answer.label),
          image_url: gameMedia(answer.image)?.url ?? null,
          // A box ticked before the type was changed must not count.
          is_correct: question.questionType === 'quiz' && Boolean(answer.isCorrect),
          detail: answer.detail || null,
        })),
        answer_description: richTextOrNull(question.answerDescription),
      })),
  }
}

/** The author decides whether several answers can be picked, whatever the number of right ones. */
function gameQuestionType({ questionType, allowsMultiple }: Question): GameQuestionType {
  if (questionType !== 'quiz') return questionType
  return allowsMultiple ? 'multiple_choice' : 'single_choice'
}

function richTextOrNull(content: Question['answerDescription']): RichText | null {
  const richText = toRichText(content)
  return richText.length > 0 ? richText : null
}

function gameMedia(media: number | Media | null | undefined): GameMedia | null {
  if (typeof media !== 'object' || !media?.url) return null
  return { kind: media.mimeType?.startsWith('audio/') ? 'audio' : 'image', url: media.url }
}
