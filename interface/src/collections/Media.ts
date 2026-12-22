import type { CollectionConfig } from 'payload'

import { authenticatedOrStaticFile } from '@/utils/Security'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: 'Média', plural: 'Médias' },
  access: { read: authenticatedOrStaticFile },
  admin: {
    description: 'Images et sons des questions.',
  },
  upload: {
    // No SVG: it can contain scripts.
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif', 'audio/*'],
    // Phone photos are far too heavy for players on a mobile network.
    resizeOptions: { width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true },
  },
  fields: [],
}
