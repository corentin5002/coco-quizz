import type { CollectionConfig } from 'payload'

import { imagesOnly } from '@/filters/imagesOnly'
import { isQuizQuestion } from '@/utils/questionConditions'
import { questionTypeOptions } from '@/utils/questionTypes'
import { validateAnswers } from '@/utils/validateAnswers'

/** Default access: every operation needs an account, so the answers stay out of reach of players. */
export const Questions: CollectionConfig = {
  slug: 'questions',
  labels: { singular: 'Question', plural: 'Questions' },
  admin: {
    useAsTitle: 'prompt',
    defaultColumns: ['prompt', 'questionType', 'updatedAt'],
  },
  fields: [
    {
      name: 'questionType',
      label: 'Type de question',
      type: 'select',
      required: true,
      defaultValue: 'quiz',
      options: questionTypeOptions,
    },
    { name: 'prompt', label: 'Énoncé', type: 'textarea', required: true, maxLength: 1000 },
    {
      name: 'media',
      label: 'Image ou son (facultatif)',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'answers',
      label: 'Réponses',
      labels: { singular: 'réponse', plural: 'réponses' },
      type: 'array',
      required: true,
      validate: validateAnswers,
      admin: {
        initCollapsed: false,
        description:
          "QCM et « Tu préfères » : de 2 à 4 réponses. « Mettre dans l'ordre » : de 2 à 7 réponses, à saisir dans le bon ordre. Elles seront mélangées pour les joueurs.",
        components: { RowLabel: '/components/admin/AnswerRowLabel#AnswerRowLabel' },
      },
      fields: [
        { name: 'label', label: 'Réponse', type: 'text', required: true, maxLength: 300 },
        {
          name: 'image',
          label: 'Image (facultatif)',
          type: 'upload',
          relationTo: 'media',
          filterOptions: imagesOnly,
          admin: {
            description: 'Paysage, portrait ou carré : elle est toujours affichée en entier.',
          },
        },
        {
          name: 'isCorrect',
          label: 'Bonne réponse',
          type: 'checkbox',
          defaultValue: false,
          admin: { condition: isQuizQuestion },
        },
        {
          name: 'detail',
          label: 'Valeur ou précision',
          type: 'text',
          maxLength: 300,
          admin: {
            description:
              "Affichée à la révélation : une date, un nombre de ventes, de vues… Obligatoire pour « Mettre dans l'ordre ».",
          },
        },
      ],
    },
  ],
}
