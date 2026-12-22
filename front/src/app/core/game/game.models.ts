// Mirror of back/app/game/protocol.py and back/app/schemas/. Keep both in sync.

export type Phase = 'lobby' | 'question' | 'reveal' | 'leaderboard' | 'finished';

export interface PlaylistSummary {
  id: number;
  title: string;
  question_count: number;
  /** Null in manual mode. */
  timer_seconds: number | null;
}

export interface GameSummary {
  code: string;
  phase: Phase;
  host_name: string;
  player_count: number;
}

export interface PlayerSession {
  code: string;
  player_id: string;
  token: string;
}

export interface PlayerView {
  id: string;
  name: string;
  is_host: boolean;
  is_playing: boolean;
  is_connected: boolean;
  is_ready: boolean;
  score: number;
  rank: number | null;
  has_answered: boolean;
  is_right: boolean | null;
}

export interface OptionView {
  id: string;
  label: string;
  detail: string | null;
  /** Only on the reveal of a "would you rather" question. */
  votes: number | null;
}

export interface QuestionView {
  prompt: string;
  question_type: 'single_choice' | 'multiple_choice' | 'ordering' | 'would_you_rather';
  media: { kind: 'image' | 'audio'; url: string } | null;
  options: OptionView[];
  your_answer: string[] | null;
  solution: string[] | null;
}

export interface GameState {
  type: 'state';
  code: string;
  phase: Phase;
  step: number;
  playlist: { id: number; title: string; timer_seconds: number | null } | null;
  start_blocker: string | null;
  question_number: number;
  question_count: number;
  /** When this state was sent. Null without timer. */
  seconds_left: number | null;
  your_id: string;
  players: PlayerView[];
  question: QuestionView | null;
}

export type ServerMessage = GameState | { type: 'error'; message: string };

export type GameCommand =
  | { type: 'ready'; is_ready: boolean }
  | { type: 'select_playlist'; playlist_id: number }
  | { type: 'answer'; step: number; option_ids: string[] }
  | { type: 'advance'; step: number };
