import type { RichText } from '@/game/types'
import type { Question } from '@/payload-types'

/** What the rich text editor of the admin panel saves. */
export type EditorContent = Question['prompt']

type EditorNode = {
  type?: string
  text?: string
  format?: unknown
  children?: EditorNode[]
}

// Bits of the "format" of a text node, set by Lexical.
const BOLD = 1
const ITALIC = 2

/** Only keeps the text, bold and italic. Blank lines around the text are dropped. */
export function toRichText(content: EditorContent | null | undefined): RichText {
  const paragraphs = (content?.root?.children ?? []) as EditorNode[]
  const segments = paragraphs.flatMap((paragraph, index) => [
    ...(index > 0 ? [plainSegment('\n')] : []),
    ...nodeSegments(paragraph),
  ])
  while (segments.length > 0 && !segments[0].text.trim()) segments.shift()
  while (segments.length > 0 && !segments[segments.length - 1].text.trim()) segments.pop()
  return segments
}

export function plainText(richText: RichText): string {
  return richText.map((segment) => segment.text).join('')
}

/** Editor content without formatting, one paragraph per line. */
export function toEditorContent(text: string): EditorContent {
  const block = { version: 1, direction: null, format: '' as const, indent: 0 }
  return {
    root: {
      ...block,
      type: 'root',
      children: text.split('\n').map((line) => ({
        ...block,
        type: 'paragraph',
        textFormat: 0,
        textStyle: '',
        children: line
          ? [
              {
                type: 'text',
                version: 1,
                text: line,
                format: 0,
                mode: 'normal',
                style: '',
                detail: 0,
              },
            ]
          : [],
      })),
    },
  }
}

function nodeSegments(node: EditorNode): RichText {
  if (node.type === 'linebreak') return [plainSegment('\n')]
  if (node.children) return node.children.flatMap(nodeSegments)
  if (!node.text) return []
  const format = typeof node.format === 'number' ? node.format : 0
  return [
    {
      // Easier to type than the character itself.
      text: node.text.replaceAll('&trade;', '™'),
      bold: (format & BOLD) !== 0,
      italic: (format & ITALIC) !== 0,
    },
  ]
}

function plainSegment(text: string) {
  return { text, bold: false, italic: false }
}
