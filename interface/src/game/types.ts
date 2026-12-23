// Mirror of back/app/game/protocol.py and back/app/schemas/game.py. Keep both in sync.

export type Phase = 'lobby' | 'question' | 'reveal' | 'finished'
export type GameQuestionType = 'single_choice' | 'multiple_choice' | 'ordering' | 'would_you_rather'
export type GameMedia = { kind: 'image' | 'audio'; url: string }

/** Formatted text, without any HTML. Line breaks are "\n" characters. */
export type TextSegment = { text: string; bold: boolean; italic: boolean }
export type RichText = TextSegment[]

export type GameSummary = {
  code: string
  phase: Phase
  host_name: string
  player_count: number
}

export type PlayerSession = {
  code: string
  player_id: string
  token: string
}

export type PlayerView = {
  id: string
  name: string
  is_host: boolean
  is_playing: boolean
  is_connected: boolean
  is_ready: boolean
  score: number
  rank: number | null
  has_answered: boolean
  /** Points earned with this question. Only on the reveal, and null for a vote. */
  gained: number | null
}

export type OptionView = {
  id: string
  label: RichText
  image_url: string | null
  detail: string | null
  /** Only on the reveal of a "would you rather" question. */
  votes: number | null
}

export type QuestionView = {
  prompt: RichText
  question_type: GameQuestionType
  media: GameMedia | null
  options: OptionView[]
  your_answer: string[] | null
  /** Null before the reveal. */
  solution: string[] | null
  /** Null before the reveal, and when the author left it empty. */
  answer_description: RichText | null
}

export type GameState = {
  type: 'state'
  code: string
  phase: Phase
  step: number
  playlist: { id: number; title: string } | null
  timer: { is_timed: boolean; seconds: number }
  is_shuffled: boolean
  start_blocker: string | null
  question_number: number
  question_count: number
  /** When this state was sent. Null without timer. */
  seconds_left: number | null
  your_id: string
  players: PlayerView[]
  question: QuestionView | null
}

export type ServerMessage = GameState | { type: 'error'; message: string }

export type GameCommand =
  | { type: 'ready'; is_ready: boolean }
  | { type: 'timer'; is_timed: boolean; seconds: number }
  | { type: 'shuffle'; is_shuffled: boolean }
  | { type: 'answer'; step: number; option_ids: string[] }
  | { type: 'advance'; step: number }

/** A whole playlist, as sent to the game service. */
export type GamePlaylist = {
  id: number
  title: string
  timer_seconds: number
  questions: {
    prompt: RichText
    question_type: GameQuestionType
    media: GameMedia | null
    options: {
      label: RichText
      image_url: string | null
      is_correct: boolean
      detail: string | null
    }[]
    answer_description: RichText | null
  }[]
}
