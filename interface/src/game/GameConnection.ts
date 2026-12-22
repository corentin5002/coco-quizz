import type { GameCommand, GameState, ServerMessage } from '@/game/types'

/** Sent by the server for an unknown game or token: trying again is pointless. */
const CLOSE_REJECTED = 4404
const MAX_RETRY_DELAY_MS = 5000

export type ConnectionSnapshot = {
  /** The server sends the whole state on each change: the last one received is the truth. */
  state: GameState | null
  status: 'connecting' | 'open' | 'lost' | 'rejected'
  /** Last request refused by the server, in French. Cleared by the next one. */
  error: string | null
}

export const INITIAL_SNAPSHOT: ConnectionSnapshot = {
  state: null,
  status: 'connecting',
  error: null,
}

/** Live link with one game, readable with useSyncExternalStore. Reconnects by itself. */
export class GameConnection {
  private snapshot = INITIAL_SNAPSHOT
  private readonly listeners = new Set<() => void>()
  private socket: WebSocket | null = null
  private retryTimer: ReturnType<typeof setTimeout> | undefined
  private failedAttempts = 0

  constructor(
    private readonly code: string,
    private readonly token: string,
  ) {}

  readonly getSnapshot = (): ConnectionSnapshot => this.snapshot

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  open(): void {
    document.addEventListener('visibilitychange', this.wakeUp)
    window.addEventListener('online', this.wakeUp)
    this.openSocket()
  }

  close(): void {
    document.removeEventListener('visibilitychange', this.wakeUp)
    window.removeEventListener('online', this.wakeUp)
    clearTimeout(this.retryTimer)
    const socket = this.socket
    // Forget it first, so that its close event does not trigger a reconnection.
    this.socket = null
    socket?.close()
  }

  readonly send = (command: GameCommand): void => {
    this.setError(null)
    if (this.socket?.readyState === WebSocket.OPEN) this.socket.send(JSON.stringify(command))
  }

  readonly setError = (error: string | null): void => {
    if (error !== this.snapshot.error) this.update({ error })
  }

  /** Phones drop the socket while locked: reconnect at once when the player is back. */
  private readonly wakeUp = (): void => {
    const isDown = this.socket === null && this.snapshot.status === 'lost'
    if (document.visibilityState === 'visible' && isDown) this.openSocket()
  }

  private openSocket(): void {
    clearTimeout(this.retryTimer)
    const scheme = location.protocol === 'https:' ? 'wss' : 'ws'
    const socket = new WebSocket(`${scheme}://${location.host}/game-socket/${this.code}`)
    this.socket = socket

    socket.onopen = () => socket.send(JSON.stringify({ type: 'join', token: this.token }))
    socket.onmessage = (event: MessageEvent<string>) => {
      if (this.socket !== socket) return
      const message = JSON.parse(event.data) as ServerMessage
      if (message.type === 'error') {
        this.update({ error: message.message })
        return
      }
      this.failedAttempts = 0
      this.update({ status: 'open', state: message })
    }
    socket.onclose = (event) => {
      if (this.socket !== socket) return
      this.socket = null
      if (event.code === CLOSE_REJECTED) {
        this.update({ status: 'rejected' })
        return
      }
      this.update({ status: 'lost' })
      const delay = Math.min(500 * 2 ** this.failedAttempts++, MAX_RETRY_DELAY_MS)
      this.retryTimer = setTimeout(() => this.openSocket(), delay)
    }
  }

  private update(changes: Partial<ConnectionSnapshot>): void {
    this.snapshot = { ...this.snapshot, ...changes }
    this.listeners.forEach((listener) => listener())
  }
}
