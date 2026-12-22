import type { Condition } from 'payload'

/** Only a quiz question has right and wrong answers to tick. */
export const isQuizQuestion: Condition = (data) => data?.questionType === 'quiz'

export const isTimedPlaylist: Condition = (data) => Boolean(data?.isTimed)
