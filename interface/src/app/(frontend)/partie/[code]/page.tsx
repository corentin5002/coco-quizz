import { GamePage } from '@/components/game/GamePage/GamePage'
import { gameService } from '@/game/gameService'
import { listPlaylists } from '@/game/playlists'

/** Address shared by the host. Changing it breaks the links already sent. */
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase()
  const [game, playlists] = await Promise.all([
    gameService.getGame(code).catch(() => undefined),
    listPlaylists(),
  ])
  return <GamePage code={code} game={game} playlists={playlists} />
}
