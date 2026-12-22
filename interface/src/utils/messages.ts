/** Result of a server action that could not be reached: no network, or the site is restarting. */
export const UNREACHABLE = {
  ok: false,
  error: 'Le serveur ne répond pas. Réessaie dans un instant.',
} as const
