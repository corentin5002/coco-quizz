import { withPayload } from '@payloadcms/next/withPayload'
import type { NextConfig } from 'next'
import path from 'path'
import { fileURLToPath } from 'url'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const gameServiceUrl = process.env.GAME_SERVICE_URL || 'http://127.0.0.1:8090'

const nextConfig: NextConfig = {
  // Phones on the home network, for "npm run dev:phone". Ignored in production.
  allowedDevOrigins: ['192.168.*.*'],
  // Its badge covers the main button on a phone.
  devIndicators: false,
  /*
  Only the socket of the live games is reachable by players. The rest of the game
  service is called by our server, see src/game/gameService.ts.
  */
  async rewrites() {
    return [{ source: '/game-socket/:code', destination: `${gameServiceUrl}/games/:code/ws` }]
  },
  turbopack: { root: dirname },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
