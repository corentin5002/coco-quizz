import type { FilterOptions } from 'payload'

/** « Médias » also holds sounds. */
export const imagesOnly: FilterOptions = () => ({ mimeType: { contains: 'image/' } })
