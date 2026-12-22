import { Component, inject, input } from '@angular/core';
import { GameConnection } from '../../../core/game/game-connection';

/** Bottom bar of every game screen: a hint and the main action, always within thumb reach. */
@Component({
  selector: 'quizz-action-bar',
  styleUrl: './action-bar.scss',
  template: `
    @if (connection.error(); as message) {
      <p class="action-bar__error" role="alert">{{ message }}</p>
    }
    @if (hint(); as text) {
      <p class="action-bar__hint" role="status">{{ text }}</p>
    }
    <ng-content />
  `,
})
export class ActionBar {
  readonly hint = input<string | null>(null);

  protected readonly connection = inject(GameConnection);
}
