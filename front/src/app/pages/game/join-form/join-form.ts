import { Component, inject, input, output, signal } from '@angular/core';
import { errorMessage, GameApi } from '../../../core/game/game-api';
import { GameSummary, PlayerSession } from '../../../core/game/game.models';
import { Button } from '../../../shared/ui/buttons/button/button';
import { TextInput } from '../../../shared/ui/text-input/text-input';

@Component({
  imports: [Button, TextInput],
  selector: 'quizz-join-form',
  styleUrl: './join-form.scss',
  templateUrl: './join-form.html',
})
export class JoinForm {
  readonly game = input.required<GameSummary>();
  readonly joined = output<PlayerSession>();

  private readonly api = inject(GameApi);

  protected readonly isJoining = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async join(event: Event, name: string): Promise<void> {
    event.preventDefault();
    if (this.isJoining()) return;
    this.isJoining.set(true);
    this.error.set(null);
    try {
      this.joined.emit(await this.api.joinGame(this.game().code, name));
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.isJoining.set(false);
    }
  }
}
