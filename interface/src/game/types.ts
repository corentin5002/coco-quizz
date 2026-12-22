// Mirror of back/app/game/protocol.py and back/app/schemas/game.py. Keep both in sync.

export type Phase = 'lobby' | 'question' | 'reveal' | 'leaderboard' | 'finished'
export type GameQuestionType = 'single_choice' | 'multiple_choice' | 'ordering' | 'would_you_rather'
export type GameMedia = { kind: 'image' | 'audio'; url: string }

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
  is_right: boolean | null
}

export type OptionView = {
  id: string
  label: string
  detail: string | null
  /** Only on the reveal of a "would you rather" question. */
  votes: number | null
}

export type QuestionView = {
  prompt: string
  question_type: GameQuestionType
  media: GameMedia | null
  options: OptionView[]
  your_answer: string[] | null
  /** Null before the reveal. */
  solution: string[] | null
}

export type GameState = {
  type: 'state'
  code: string
  phase: Phase
  step: number
  playlist: { id: number; title: string; timer_seconds: number | null } | null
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
  | { type: 'answer'; step: number; option_ids: string[] }
  | { type: 'advance'; step: number }

/** A whole playlist, as sent to the game service. */
export type GamePlaylist = {
  id: number
  title: string
  timer_seconds: number | null
  questions: {
    prompt: string
    question_type: GameQuestionType
    media: GameMedia | null
    options: { label: string; is_correct: boolean; detail: string | null }[]
  }[]
}
