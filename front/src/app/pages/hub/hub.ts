import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { errorMessage, GameApi } from '../../core/game/game-api';
import { SessionStore } from '../../core/game/session-store';
import { Button } from '../../shared/ui/buttons/button/button';
import { Choice, ChoiceList } from '../../shared/ui/choice-list/choice-list';
import { TextInput } from '../../shared/ui/text-input/text-input';

@Component({
  imports: [Button, ChoiceList, TextInput],
  selector: 'quizz-hub',
  styleUrl: './hub.scss',
  templateUrl: './hub.html',
})
export class Hub {
  private readonly api = inject(GameApi);
  private readonly router = inject(Router);
  private readonly sessions = inject(SessionStore);

  protected readonly roles: Choice<boolean>[] = [
    { value: true, label: 'Je joue aussi', hint: 'Tu réponds et tu fais avancer la partie.' },
    { value: false, label: 'Maître du jeu', hint: 'Tu ne réponds pas, tu révèles les réponses.' },
  ];
  protected readonly hostPlays = signal<boolean | null>(true);
  protected readonly isCreating = signal(false);
  protected readonly error = signal<string | null>(null);

  protected async create(event: Event, name: string): Promise<void> {
    event.preventDefault();
    if (this.isCreating()) return;
    this.isCreating.set(true);
    this.error.set(null);
    try {
      const session = await this.api.createGame(name, this.hostPlays() ?? true);
      this.sessions.save(session.code, session.token);
      await this.router.navigate(['/partie', session.code]);
    } catch (error) {
      this.error.set(errorMessage(error));
    } finally {
      this.isCreating.set(false);
    }
  }
}
