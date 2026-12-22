import type { CollectionConfig } from 'payload'

import { isTimedPlaylist } from '@/utils/questionConditions'

/** « Collection » in the interface. Named "playlist" here, a Payload collection being a table. */
export const Playlists: CollectionConfig = {
  slug: 'playlists',
  labels: { singular: 'Collection', plural: 'Collections' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'isTimed', 'timerSeconds', 'updatedAt'],
  },
  fields: [
    { name: 'title', label: 'Titre', type: 'text', required: true, maxLength: 100 },
    {
      name: 'isTimed',
      label: 'Avec timer',
      type: 'checkbox',
      defaultValue: false,
      admin: {
        description:
          "La réponse se révèle toute seule à la fin du temps. Sans timer, c'est l'hôte qui la révèle.",
      },
    },
    {
      name: 'timerSeconds',
      label: 'Durée par question (en secondes)',
      type: 'number',
      required: true,
      defaultValue: 60,
      min: 5,
      max: 600,
      admin: { condition: isTimedPlaylist },
    },
    {
      name: 'questions',
      label: 'Questions',
      type: 'relationship',
      relationTo: 'questions',
      hasMany: true,
      required: true,
      admin: { description: "Posées dans cet ordre. Glisse-les pour changer l'ordre." },
    },
  ],
}
