import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { errorMessage, GameApi } from '../../core/game/game-api';
import { GameConnection } from '../../core/game/game-connection';
import { GameSummary, PlayerSession } from '../../core/game/game.models';
import { SessionStore } from '../../core/game/session-store';
import { Button } from '../../shared/ui/buttons/button/button';
import { JoinForm } from './join-form/join-form';
import { Lobby } from './lobby/lobby';
import { Question } from './question/question';
import { Ranking } from './ranking/ranking';

/** Everything that happens at the shared link: joining, waiting in the lobby, then playing. */
@Component({
  imports: [Button, JoinForm, Lobby, Question, Ranking, RouterLink],
  providers: [GameConnection],
  selector: 'quizz-game-page',
  styleUrl: './game.scss',
  templateUrl: './game.html',
})
export class GamePage {
  /** From the route. */
  readonly code = input.required<string>();

  protected readonly connection = inject(GameConnection);
  private readonly api = inject(GameApi);
  private readonly sessions = inject(SessionStore);

  /** Set while the visitor has not joined yet. */
  protected readonly invitation = signal<GameSummary | null>(null);
  protected readonly problem = signal<{ message: string; canRetry: boolean } | null>(null);

  /** The reveal happens on the same screen as its question. */
  private readonly screen = computed(() => {
    const state = this.connection.state();
    return (
      state && `${state.phase === 'reveal' ? 'question' : state.phase}-${state.question_number}`
    );
  });

  constructor() {
    effect(() => {
      if (this.screen()) window.scrollTo(0, 0);
    });
    effect(() => {
      const code = this.code().toUpperCase();
      untracked(() => this.enter(code));
    });
    effect(() => {
      if (this.connection.status() !== 'rejected') return;
      untracked(() => {
        const code = this.code().toUpperCase();
        this.sessions.remove(code);
        void this.loadInvitation(code);
      });
    });
  }

  protected enter(code = this.code().toUpperCase()): void {
    const token = this.sessions.get(code);
    if (token) this.connection.connect(code, token);
    else void this.loadInvitation(code);
  }

  protected joined(session: PlayerSession): void {
    this.sessions.save(session.code, session.token);
    this.invitation.set(null);
    this.connection.connect(session.code, session.token);
  }

  private async loadInvitation(code: string): Promise<void> {
    this.problem.set(null);
    try {
      this.invitation.set(await this.api.getGame(code));
    } catch (error) {
      const isGone = error instanceof HttpErrorResponse && error.status === 404;
      this.problem.set({
        message: isGone ? "Cette partie n'existe pas ou n'existe plus." : errorMessage(error),
        canRetry: !isGone,
      });
    }
  }
}
