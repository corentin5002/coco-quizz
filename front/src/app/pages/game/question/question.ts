import { Component, computed, inject, input, linkedSignal, untracked } from '@angular/core';
import { GameConnection } from '../../../core/game/game-connection';
import { GameState, QuestionView } from '../../../core/game/game.models';
import { Button } from '../../../shared/ui/buttons/button/button';
import { ActionBar } from '../action-bar/action-bar';
import { AnswerOption, VoteResult } from './answer-option/answer-option';
import { Countdown } from './countdown/countdown';

interface DisplayedOption {
  id: string;
  label: string;
  detail: string | null;
  isSelected: boolean;
  rank: number | null;
  verdict: 'right' | 'wrong' | null;
  result: VoteResult | null;
  isCelebrated: boolean;
}

/** One question, from its display to the reveal of the right answers. */
@Component({
  imports: [ActionBar, AnswerOption, Button, Countdown],
  selector: 'quizz-question',
  styleUrl: './question.scss',
  templateUrl: './question.html',
})
export class Question {
  readonly state = input.required<GameState>();
  readonly question = input.required<QuestionView>();

  private readonly connection = inject(GameConnection);

  // Its own computed, so that a new state at the same step does not reset the selection.
  private readonly step = computed(() => this.state().step);

  /** Shown at once, without waiting for the server. Back to the saved answer at each step. */
  private readonly selection = linkedSignal<number, string[]>({
    source: this.step,
    computation: () => untracked(() => this.question().your_answer ?? []),
  });

  protected readonly you = computed(() => {
    const { players, your_id } = this.state();
    return players.find((player) => player.id === your_id)!;
  });
  protected readonly isRevealed = computed(() => this.question().solution !== null);
  protected readonly canAnswer = computed(
    () => this.you().is_playing && !this.isRevealed() && this.connection.status() === 'open',
  );

  protected readonly instruction = computed(() => {
    switch (this.question().question_type) {
      case 'single_choice':
        return 'Une seule bonne réponse';
      case 'multiple_choice':
        return 'Plusieurs réponses possibles';
      case 'ordering':
        return "Touche les réponses dans l'ordre";
      case 'would_you_rather':
        return 'Pas de bonne réponse, juste ton avis';
    }
  });

  protected readonly options = computed<DisplayedOption[]>(() => {
    const { options, solution, question_type } = this.question();
    const selection = this.selection();

    if (question_type === 'would_you_rather') {
      const total = options.reduce((sum, option) => sum + (option.votes ?? 0), 0);
      return options.map((option) => ({
        ...option,
        isSelected: selection.includes(option.id),
        rank: null,
        verdict: null,
        result:
          option.votes === null
            ? null
            : { votes: option.votes, percent: Math.round((option.votes / (total || 1)) * 100) },
        isCelebrated: false,
      }));
    }

    if (question_type !== 'ordering') {
      return options.map((option) => {
        const isSelected = selection.includes(option.id);
        const isRight = solution?.includes(option.id) ?? false;
        return {
          ...option,
          isSelected,
          rank: null,
          verdict: isRight ? 'right' : solution && isSelected ? 'wrong' : null,
          result: null,
          isCelebrated: isRight && isSelected,
        };
      });
    }

    if (!solution) {
      return options.map((option) => {
        const index = selection.indexOf(option.id);
        const isSelected = index >= 0;
        const rank = isSelected ? index + 1 : null;
        return { ...option, isSelected, rank, verdict: null, result: null, isCelebrated: false };
      });
    }

    // Revealed in the expected order, green where the player had the right one.
    return solution.map((id, index) => {
      const isMisplaced = selection.length > 0 && selection[index] !== id;
      return {
        ...options.find((option) => option.id === id)!,
        isSelected: false,
        rank: index + 1,
        verdict: isMisplaced ? 'wrong' : 'right',
        result: null,
        isCelebrated: this.you().is_right === true,
      };
    });
  });

  protected readonly hint = computed(() => {
    const players = this.state().players.filter((player) => player.is_playing);
    const you = this.you();
    if (this.isRevealed()) {
      if (this.question().question_type === 'would_you_rather') {
        const count = players.filter((player) => player.has_answered).length;
        return `${count} joueur${count > 1 ? 's ont' : ' a'} voté`;
      }
      if (you.is_playing) {
        if (you.is_right) return 'Bien joué, +1 point !';
        return you.has_answered ? 'Raté, pas de point' : "Tu n'as pas répondu";
      }
      const rightCount = players.filter((player) => player.is_right).length;
      return `${rightCount} sur ${players.length} ont trouvé`;
    }
    if (you.is_host) {
      const expected = players.filter((player) => player.is_connected || player.has_answered);
      const answered = expected.filter((player) => player.has_answered).length;
      return `${answered} réponse${answered > 1 ? 's' : ''} sur ${expected.length}`;
    }
    return you.has_answered ? 'Réponse enregistrée, tu peux encore changer' : 'À toi de répondre';
  });

  protected readonly nextLabel = computed(() => {
    if (!this.isRevealed()) {
      return this.question().question_type === 'would_you_rather'
        ? 'Révéler les votes'
        : 'Révéler la réponse';
    }
    const { question_number, question_count } = this.state();
    return question_number === question_count ? 'Voir le résultat final' : 'Voir le classement';
  });

  protected pick(id: string): void {
    const { question_type, options } = this.question();
    const previous = this.selection();
    let selection = [id];
    if (question_type === 'multiple_choice' || question_type === 'ordering') {
      selection = previous.includes(id)
        ? previous.filter((other) => other !== id)
        : [...previous, id];
    }
    this.selection.set(selection);

    // An unfinished order is not an answer yet: an empty list takes back the previous one.
    const isUnfinished = question_type === 'ordering' && selection.length < options.length;
    this.connection.send({
      type: 'answer',
      step: this.state().step,
      option_ids: isUnfinished ? [] : selection,
    });
  }

  protected next(): void {
    this.connection.send({ type: 'advance', step: this.state().step });
  }
}
