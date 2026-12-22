import { useId } from 'react'

import './ChoiceList.scss'

export type Choice<T> = { value: T; label: string; hint: string }

type Props<T> = {
  legend: string
  choices: Choice<T>[]
  value: T | null
  onChange: (value: T) => void
}

/** Pick one item among a few, as large touch targets. */
export function ChoiceList<T extends string | number | boolean>({
  legend,
  choices,
  value,
  onChange,
}: Props<T>) {
  const groupName = useId()

  return (
    <fieldset className="choice-list">
      <legend className="choice-list__legend">{legend}</legend>
      {choices.map((choice) => (
        <label key={String(choice.value)} className="choice-list__item">
          <input
            className="choice-list__radio"
            type="radio"
            name={groupName}
            checked={choice.value === value}
            onChange={() => onChange(choice.value)}
          />
          <span className="choice-list__text">
            <span className="choice-list__label">{choice.label}</span>
            <span className="choice-list__hint">{choice.hint}</span>
          </span>
        </label>
      ))}
    </fieldset>
  )
}
