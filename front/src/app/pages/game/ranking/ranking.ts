import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GameConnection } from '../../../core/game/game-connection';
import { GameState } from '../../../core/game/game.models';
import { Button } from '../../../shared/ui/buttons/button/button';
import { ActionBar } from '../action-bar/action-bar';

/** Scores, between two questions and at the end of the game. */
@Component({
  imports: [ActionBar, Button, RouterLink],
  selector: 'quizz-ranking',
  styleUrl: './ranking.scss',
  templateUrl: './ranking.html',
})
export class Ranking {
  readonly state = input.required<GameState>();

  private readonly connection = inject(GameConnection);

  protected readonly isFinal = computed(() => this.state().phase === 'finished');
  protected readonly isHost = computed(() => {
    const { players, your_id } = this.state();
    return players.some((player) => player.id === your_id && player.is_host);
  });
  /** A game master has no rank. */
  protected readonly ranked = computed(() =>
    this.state()
      .players.filter((player) => player.rank !== null)
      .sort((a, b) => a.rank! - b.rank!),
  );

  protected next(): void {
    this.connection.send({ type: 'advance', step: this.state().step });
  }
}
