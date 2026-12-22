import { Injectable } from '@angular/core';

const PREFIX = 'quizz.token.';

/**
 * Player tokens by game code: they let a player come back after a refresh or a phone lock.
 * Storage can be unavailable (private browsing): the game still works, without coming back.
 */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly memory = new Map<string, string>();

  get(code: string): string | null {
    try {
      return localStorage.getItem(PREFIX + code) ?? this.memory.get(code) ?? null;
    } catch {
      return this.memory.get(code) ?? null;
    }
  }

  save(code: string, token: string): void {
    this.memory.set(code, token);
    try {
      localStorage.setItem(PREFIX + code, token);
    } catch {
      // Kept in memory only.
    }
  }

  remove(code: string): void {
    this.memory.delete(code);
    try {
      localStorage.removeItem(PREFIX + code);
    } catch {
      // Nothing was stored.
    }
  }
}
