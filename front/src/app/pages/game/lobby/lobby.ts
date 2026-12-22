import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { GameConnection } from '../../../core/game/game-connection';
import { GameState, PlayerView, PlaylistSummary } from '../../../core/game/game.models';
import { Button } from '../../../shared/ui/buttons/button/button';
import { Choice, ChoiceList } from '../../../shared/ui/choice-list/choice-list';
import { ActionBar } from '../action-bar/action-bar';
import { ShareLink } from './share-link/share-link';

@Component({
  imports: [ActionBar, Button, ChoiceList, ShareLink],
  selector: 'quizz-lobby',
  styleUrl: './lobby.scss',
  templateUrl: './lobby.html',
})
export class Lobby {
  readonly state = input.required<GameState>();

  private readonly connection = inject(GameConnection);

  protected readonly you = computed(() => {
    const { players, your_id } = this.state();
    return players.find((player) => player.id === your_id)!;
  });
  protected readonly link = computed(() => `${location.origin}/partie/${this.state().code}`);

  /** Only the host picks the playlist, so only the host loads the list. */
  protected readonly playlists = httpResource<PlaylistSummary[]>(() =>
    this.you().is_host ? '/api/playlists' : undefined,
  );
  protected readonly playlistChoices = computed<Choice<number>[]>(() => {
    if (!this.playlists.hasValue()) return [];
    return this.playlists.value().map((playlist) => ({
      value: playlist.id,
      label: playlist.title,
      hint: `${playlist.question_count} question${playlist.question_count > 1 ? 's' : ''}, ${this.mode(playlist)}`,
    }));
  });

  protected status(player: PlayerView): { label: string; tone: 'accent' | 'ready' | 'waiting' } {
    if (!player.is_connected) return { label: 'Déconnecté', tone: 'waiting' };
    if (player.is_host) {
      return { label: player.is_playing ? 'Hôte' : 'Maître du jeu', tone: 'accent' };
    }
    return player.is_ready
      ? { label: 'Prêt', tone: 'ready' }
      : { label: 'Pas encore prêt', tone: 'waiting' };
  }

  protected mode({ timer_seconds: seconds }: { timer_seconds: number | null }): string {
    return seconds === null ? 'sans timer' : `${seconds} s par question`;
  }

  protected selectPlaylist(id: number | null): void {
    if (id !== null) this.connection.send({ type: 'select_playlist', playlist_id: id });
  }

  protected toggleReady(): void {
    this.connection.send({ type: 'ready', is_ready: !this.you().is_ready });
  }

  protected start(): void {
    this.connection.send({ type: 'advance', step: this.state().step });
  }
}
