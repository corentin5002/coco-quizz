import { DestroyRef, inject, Injectable, signal } from '@angular/core';
import { GameCommand, GameState, ServerMessage } from './game.models';

/** Sent by the server for an unknown game or token: trying again is pointless. */
const CLOSE_REJECTED = 4404;
const MAX_RETRY_DELAY_MS = 5000;

export type ConnectionStatus = 'connecting' | 'open' | 'lost' | 'rejected';

/**
 * Live link with one game. Provided by the game page, so it closes with it.
 * The server sends the whole state on each change: the last one received is the truth.
 */
@Injectable()
export class GameConnection {
  readonly state = signal<GameState | null>(null);
  readonly status = signal<ConnectionStatus>('connecting');
  /** Last command refused by the server, in French. Cleared by the next command. */
  readonly error = signal<string | null>(null);

  private socket: WebSocket | null = null;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;
  private failedAttempts = 0;
  private open: () => void = () => undefined;

  constructor() {
    // Phones drop the socket while locked: reconnect at once when the player is back.
    const wakeUp = () => {
      const isDown = this.socket === null && this.status() === 'lost';
      if (document.visibilityState === 'visible' && isDown) this.open();
    };
    document.addEventListener('visibilitychange', wakeUp);
    window.addEventListener('online', wakeUp);

    inject(DestroyRef).onDestroy(() => {
      document.removeEventListener('visibilitychange', wakeUp);
      window.removeEventListener('online', wakeUp);
      this.close();
    });
  }

  connect(code: string, token: string): void {
    this.close();
    this.state.set(null);
    this.status.set('connecting');
    this.failedAttempts = 0;
    this.open = () => this.openSocket(code, token);
    this.open();
  }

  send(command: GameCommand): void {
    this.error.set(null);
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(command));
  }

  private openSocket(code: string, token: string): void {
    clearTimeout(this.retryTimer);
    const scheme = location.protocol === 'https:' ? 'wss' : 'ws';
    const socket = new WebSocket(
      `${scheme}://${location.host}/ws/games/${encodeURIComponent(code)}`,
    );
    this.socket = socket;

    socket.onopen = () => socket.send(JSON.stringify({ type: 'join', token }));
    socket.onmessage = (event: MessageEvent<string>) => {
      const message = JSON.parse(event.data) as ServerMessage;
      if (message.type === 'error') {
        this.error.set(message.message);
        return;
      }
      this.failedAttempts = 0;
      this.status.set('open');
      this.state.set(message);
    };
    socket.onclose = (event) => {
      if (this.socket !== socket) return;
      this.socket = null;
      if (event.code === CLOSE_REJECTED) {
        this.status.set('rejected');
        return;
      }
      this.status.set('lost');
      const delay = Math.min(500 * 2 ** this.failedAttempts++, MAX_RETRY_DELAY_MS);
      this.retryTimer = setTimeout(() => this.open(), delay);
    };
  }

  private close(): void {
    clearTimeout(this.retryTimer);
    const socket = this.socket;
    // Forget it first, so that its close event does not trigger a reconnection.
    this.socket = null;
    socket?.close();
  }
}
