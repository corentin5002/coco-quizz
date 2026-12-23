import { postgresAdapter } from '@payloadcms/db-postgres'
import {
  BoldFeature,
  FixedToolbarFeature,
  ItalicFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'
import { en } from '@payloadcms/translations/languages/en'
import { fr } from '@payloadcms/translations/languages/fr'
import path from 'path'
import { buildConfig } from 'payload'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

import { Media } from '@/collections/Media'
import { Playlists } from '@/collections/Playlists'
import { Questions } from '@/collections/Questions'
import { Users } from '@/collections/Users'

const dirname = path.dirname(fileURLToPath(import.meta.url))

export default buildConfig({
  admin: {
    user: Users.slug,
    dateFormat: 'dd/MM/yyyy',
    // The default one sends a hash of the email to gravatar.com.
    avatar: 'default',
    importMap: { baseDir: path.resolve(dirname) },
    meta: { titleSuffix: ' — Quizz' },
  },
  collections: [Playlists, Questions, Media, Users],
  // Only what utils/richText.ts sends to the players.
  editor: lexicalEditor({
    features: [FixedToolbarFeature(), BoldFeature(), ItalicFeature()],
  }),
  secret: process.env.PAYLOAD_SECRET || '',
  /*
  Payload only checks the origin of the admin cookie when this array is not empty:
  set PAYLOAD_PUBLIC_SERVER_URL in production.
  */
  csrf: process.env.PAYLOAD_PUBLIC_SERVER_URL ? [process.env.PAYLOAD_PUBLIC_SERVER_URL] : [],
  graphQL: { disable: true },
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    push: false,
    migrationDir: path.resolve(dirname, 'migrations'),
    pool: { connectionString: process.env.DATABASE_URL || '' },
  }),
  i18n: { fallbackLanguage: 'fr', supportedLanguages: { en, fr } },
  sharp,
})
