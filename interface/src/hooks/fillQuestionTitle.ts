import type { CollectionBeforeChangeHook } from 'payload'

import type { Question } from '@/payload-types'
import { plainText, toRichText } from '@/utils/richText'

/** Payload cannot name a question after a rich text field, so its text is copied. */
export const fillQuestionTitle: CollectionBeforeChangeHook<Question> = ({ data }) => {
  if (data.prompt) data.title = plainText(toRichText(data.prompt)).replace(/\s+/g, ' ').trim()
  return data
}
