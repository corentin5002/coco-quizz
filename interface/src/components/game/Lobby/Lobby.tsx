'use client'

import { choosePlaylist } from '@/actions/game'
import { ActionBar } from '@/components/game/ActionBar/ActionBar'
import { ShareLink } from '@/components/game/ShareLink/ShareLink'
import { TimerSettings } from '@/components/game/TimerSettings/TimerSettings'
import { Button } from '@/components/ui/Button/Button'
import { ChoiceList } from '@/components/ui/ChoiceList/ChoiceList'
import { Switch } from '@/components/ui/Switch/Switch'
import { findYou, useLiveGame } from '@/game/GameContext'
import type { PlaylistSummary } from '@/game/playlists'
import type { GameState, PlayerView } from '@/game/types'
import { UNREACHABLE } from '@/utils/messages'

import './Lobby.scss'

type Props = { state: GameState; playlists: PlaylistSummary[] }

export function Lobby({ state, playlists }: Props) {
  const { token, send, setError } = useLiveGame()
  const you = findYou(state)

  async function selectPlaylist(playlistId: number) {
    const input = { code: state.code, token, playlistId }
    const result = await choosePlaylist(input).catch(() => UNREACHABLE)
    setError(result.ok ? null : result.error)
  }

  return (
    <div className="game-screen">
      <main className="lobby">
        <h1 className="lobby__title">{you.is_host ? 'Ta partie' : 'Salon'}</h1>

        {you.is_host && <ShareLink link={`${location.origin}/partie/${state.code}`} />}

        <section>
          <h2 className="lobby__heading">
            Joueurs <span className="lobby__count">{state.players.length}</span>
          </h2>
          <ul className="lobby__players">
            {state.players.map((player) => (
              <PlayerRow key={player.id} player={player} isYou={player.id === you.id} />
            ))}
          </ul>
        </section>

        {you.is_host && playlists.length > 0 && (
          <ChoiceList
            legend="Collection de questions"
            choices={playlists.map((playlist) => ({
              value: playlist.id,
              label: playlist.title,
              hint: `${playlist.questionCount} question${playlist.questionCount > 1 ? 's' : ''}, ${playlist.timerSeconds} s par question`,
            }))}
            value={state.playlist?.id ?? null}
            onChange={selectPlaylist}
          />
        )}
        {(!you.is_host || playlists.length === 0) && (
          <section>
            <h2 className="lobby__heading">Collection de questions</h2>
            <p className="lobby__playlist">
              {you.is_host
                ? "Aucune collection pour l'instant : crée-la dans l'administration, puis recharge cette page."
                : state.playlist
                  ? `${state.playlist.title}, ${state.timer.is_timed ? `${state.timer.seconds} s par question` : 'sans minuteur'}`
                  : "L'hôte n'a pas encore choisi."}
            </p>
          </section>
        )}
      </main>

      {you.is_host ? (
        <ActionBar hint={state.start_blocker ?? 'Tout le monde est prêt'}>
          {/* Here and not under the playlists: a long list would hide it. */}
          {state.playlist && <TimerSettings timer={state.timer} />}
          {state.playlist && (
            <Switch
              label="Mélanger les questions"
              checked={state.is_shuffled}
              onChange={(isShuffled) => send({ type: 'shuffle', is_shuffled: isShuffled })}
            />
          )}
          <Button
            disabled={state.start_blocker !== null}
            onClick={() => send({ type: 'advance', step: state.step })}
          >
            Lancer la partie
          </Button>
        </ActionBar>
      ) : (
        <ActionBar hint={you.is_ready ? "Tu es prêt. L'hôte va lancer la partie." : null}>
          <Button
            variant={you.is_ready ? 'secondary' : 'primary'}
            onClick={() => send({ type: 'ready', is_ready: !you.is_ready })}
          >
            {you.is_ready ? 'Je ne suis plus prêt' : 'Je suis prêt'}
          </Button>
        </ActionBar>
      )}
    </div>
  )
}

function PlayerRow({ player, isYou }: { player: PlayerView; isYou: boolean }) {
  const status = playerStatus(player)

  return (
    <li className={`lobby__player${player.is_connected ? '' : ' lobby__player--offline'}`}>
      <span className="lobby__name">
        {player.name}
        {isYou && <span className="lobby__you"> (toi)</span>}
      </span>
      <span className={`lobby__status lobby__status--${status.tone}`}>{status.label}</span>
    </li>
  )
}

function playerStatus(player: PlayerView): { label: string; tone: 'accent' | 'ready' | 'waiting' } {
  if (!player.is_connected) return { label: 'Déconnecté', tone: 'waiting' }
  if (player.is_host) return { label: player.is_playing ? 'Hôte' : 'Maître du jeu', tone: 'accent' }
  return player.is_ready
    ? { label: 'Prêt', tone: 'ready' }
    : { label: 'Pas encore prêt', tone: 'waiting' }
}
