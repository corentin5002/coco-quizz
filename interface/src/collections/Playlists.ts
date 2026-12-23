import type { CollectionConfig } from 'payload'

/** « Collection » in the interface. Named "playlist" here, a Payload collection being a table. */
export const Playlists: CollectionConfig = {
  slug: 'playlists',
  labels: { singular: 'Collection', plural: 'Collections' },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'timerSeconds', 'updatedAt'],
  },
  fields: [
    { name: 'title', label: 'Titre', type: 'text', required: true, maxLength: 100 },
    {
      name: 'timerSeconds',
      label: 'Durée par question (en secondes)',
      type: 'number',
      required: true,
      defaultValue: 60,
      min: 5,
      max: 600,
      admin: {
        description:
          "Proposée à l'hôte au moment de lancer : il peut la changer, ou jouer sans minuteur.",
      },
    },
    {
      name: 'questions',
      label: 'Questions',
      type: 'relationship',
      relationTo: 'questions',
      hasMany: true,
      required: true,
      admin: {
        description:
          "Posées dans cet ordre, sauf si l'hôte choisit de les mélanger. Glisse-les pour changer l'ordre.",
      },
    },
  ],
}
