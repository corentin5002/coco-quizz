import type { CollectionConfig } from 'payload'

/** Only people who write questions have an account. Players do not. */
export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: 'Utilisateur', plural: 'Utilisateurs' },
  admin: { useAsTitle: 'email' },
  auth: {
    cookies: { secure: process.env.NODE_ENV === 'production' },
    lockTime: 60 * 60 * 1000,
  },
  // Email and password added by default
  fields: [],
}
