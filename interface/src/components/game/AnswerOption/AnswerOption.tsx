import { ParticleBurst } from '@/components/game/ParticleBurst/ParticleBurst'
import { RichText } from '@/components/ui/RichText/RichText'
import type { DisplayedOption } from '@/game/displayOptions'

import './AnswerOption.scss'

type Props = {
  option: DisplayedOption
  /** Picture above the text, instead of a small one next to it. */
  isCard: boolean
  disabled: boolean
  onPick: () => void
}

/** One possible answer, picked with a touch. */
export function AnswerOption({ option, isCard, disabled, onPick }: Props) {
  return (
    <button
      type="button"
      className={`${answerClassName(option)}${isCard ? ' answer-option--card' : ''}`}
      aria-pressed={option.isSelected}
      disabled={disabled}
      onClick={onPick}
    >
      <AnswerContent option={option} />
    </button>
  )
}

export function answerClassName({ isSelected, verdict, isCelebrated }: DisplayedOption): string {
  return [
    'answer-option',
    isSelected && 'answer-option--selected',
    verdict && `answer-option--${verdict}`,
    isCelebrated && 'answer-option--celebrated',
  ]
    .filter(Boolean)
    .join(' ')
}

export function AnswerContent({ option }: { option: DisplayedOption }) {
  const { label, imageUrl, detail, rank, pickedRank, verdict, result, isCelebrated } = option

  return (
    <>
      {result && (
        <span
          className="answer-option__gauge"
          style={{ backgroundSize: `${result.percent}% 100%` }}
        />
      )}
      {rank !== null && <span className="answer-option__rank">{rank}</span>}
      {imageUrl && (
        // Already resized by Payload. The text next to it says what it shows.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="answer-option__image" src={imageUrl} alt="" />
      )}
      <span className="answer-option__text">
        <RichText value={label} />
        {detail && <span className="answer-option__detail">{detail}</span>}
        {pickedRank && <span className="answer-option__picked-rank">Ta place : {pickedRank}</span>}
      </span>
      {result && (
        <span className="answer-option__votes">
          {result.votes} vote{result.votes > 1 ? 's' : ''}
          <span className="answer-option__share">{result.percent}&nbsp;%</span>
        </span>
      )}
      {/* No tick on a right answer the player missed: green alone means « c'était celle-là ». */}
      {(verdict === 'wrong' || isCelebrated) && (
        <span className="answer-option__mark" aria-hidden="true">
          {isCelebrated ? '✓' : '✕'}
        </span>
      )}
      {verdict && <span className="visually-hidden">{verdictLabel(option)}</span>}
      {isCelebrated && <ParticleBurst />}
    </>
  )
}

/** For screen readers. */
function verdictLabel({ verdict, isCelebrated }: DisplayedOption): string {
  if (verdict === 'wrong') return 'Mauvaise réponse'
  return isCelebrated ? 'Bonne réponse, trouvée' : 'Bonne réponse, pas trouvée'
}
