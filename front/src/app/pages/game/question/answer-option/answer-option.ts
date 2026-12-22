import { Component, input } from '@angular/core';
import { ParticleBurst } from '../particle-burst/particle-burst';

export interface VoteResult {
  votes: number;
  percent: number;
}

/** One possible answer. The host stays a real `<button>`, disabled when it cannot be picked. */
@Component({
  imports: [ParticleBurst],
  selector: 'button[quizzAnswerOption]',
  host: {
    type: 'button',
    '[attr.aria-pressed]': 'isSelected()',
    '[class.answer-option--selected]': 'isSelected()',
    '[class.answer-option--right]': "verdict() === 'right'",
    '[class.answer-option--wrong]': "verdict() === 'wrong'",
    '[class.answer-option--celebrated]': 'isCelebrated()',
  },
  styleUrl: './answer-option.scss',
  templateUrl: './answer-option.html',
})
export class AnswerOption {
  readonly label = input.required<string>();
  readonly detail = input<string | null>(null);
  readonly isSelected = input(false);
  /** Position in an "ordering" question. */
  readonly rank = input<number | null>(null);
  /** Set on reveal only. */
  readonly verdict = input<'right' | 'wrong' | null>(null);
  /** Result of a vote, on reveal only. */
  readonly result = input<VoteResult | null>(null);
  /** The player found this right answer. */
  readonly isCelebrated = input(false);
}
