import type { RichTextFieldValidation } from 'payload'

import { type EditorContent, plainText, toRichText } from '@/utils/richText'

/** Rich text fields have no "maxLength". The formatting does not count. */
export const validateRichText =
  (maxLength: number): RichTextFieldValidation =>
  (value, { required }) => {
    const { length } = plainText(toRichText(value as EditorContent | null | undefined))
    if (required && length === 0) return 'Ce champ est obligatoire.'
    if (length > maxLength) return `${maxLength} caractères maximum (${length} actuellement).`
    return true
  }
