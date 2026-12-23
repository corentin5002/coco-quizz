import type { RichText as RichTextValue } from '@/game/types'

import './RichText.scss'

/** Text with bold and italic, rendered without any HTML coming from the data. */
export function RichText({ value }: { value: RichTextValue }) {
  return (
    <span className="rich-text">
      {value.map(({ text, bold, italic }, index) => {
        const content = italic ? <em>{text}</em> : text
        return bold ? <strong key={index}>{content}</strong> : <span key={index}>{content}</span>
      })}
    </span>
  )
}
