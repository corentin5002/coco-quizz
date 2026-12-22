import { ParticleBurst } from '@/components/game/ParticleBurst/ParticleBurst'
import type { DisplayedOption } from '@/game/displayOptions'

import './AnswerOption.scss'

type Props = { option: DisplayedOption; disabled: boolean; onPick: () => void }

/** One possible answer. */
export function AnswerOption({ option, disabled, onPick }: Props) {
  const { label, detail, isSelected, rank, verdict, result, isCelebrated } = option
  const className = [
    'answer-option',
    isSelected && 'answer-option--selected',
    verdict && `answer-option--${verdict}`,
    isCelebrated && 'answer-option--celebrated',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button
      type="button"
      className={className}
      aria-pressed={isSelected}
      disabled={disabled}
      onClick={onPick}
    >
      {result && (
        <span
          className="answer-option__gauge"
          style={{ backgroundSize: `${result.percent}% 100%` }}
        />
      )}
      {rank !== null && <span className="answer-option__rank">{rank}</span>}
      <span className="answer-option__text">
        {label}
        {detail && <span className="answer-option__detail">{detail}</span>}
      </span>
      {result && (
        <span className="answer-option__votes">
          {result.votes} vote{result.votes > 1 ? 's' : ''}
          <span className="answer-option__share">{result.percent}&nbsp;%</span>
        </span>
      )}
      {verdict && (
        <>
          <span className="answer-option__mark" aria-hidden="true">
            {verdict === 'right' ? '✓' : '✕'}
          </span>
          <span className="visually-hidden">
            {verdict === 'right' ? 'Bonne réponse' : 'Mauvaise réponse'}
          </span>
        </>
      )}
      {isCelebrated && <ParticleBurst />}
    </button>
  )
}
