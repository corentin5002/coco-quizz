import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { GameSummary, PlayerSession } from './game.models';

@Injectable({ providedIn: 'root' })
export class GameApi {
  private readonly http = inject(HttpClient);

  createGame(hostName: string, hostPlays: boolean): Promise<PlayerSession> {
    const body = { host_name: hostName, host_plays: hostPlays };
    return firstValueFrom(this.http.post<PlayerSession>('/api/games', body));
  }

  getGame(code: string): Promise<GameSummary> {
    return firstValueFrom(this.http.get<GameSummary>(`/api/games/${encodeURIComponent(code)}`));
  }

  joinGame(code: string, name: string): Promise<PlayerSession> {
    const url = `/api/games/${encodeURIComponent(code)}/players`;
    return firstValueFrom(this.http.post<PlayerSession>(url, { name }));
  }
}

/** The API explains 404 and 409 errors in French, ready to be displayed. */
export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse && [404, 409].includes(error.status)) {
    const detail: unknown = error.error?.detail;
    if (typeof detail === 'string') return detail;
  }
  return 'Le serveur ne répond pas. Réessaie dans un instant.';
}
