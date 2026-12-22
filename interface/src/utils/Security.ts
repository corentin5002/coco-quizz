import type { Access } from 'payload'

export const authenticated: Access = ({ req: { user } }) => Boolean(user)

/** Players are not logged in: they can open a file they were given the address of, not list them. */
export const authenticatedOrStaticFile: Access = ({ req: { user }, isReadingStaticFile }) =>
  Boolean(user) || isReadingStaticFile === true
