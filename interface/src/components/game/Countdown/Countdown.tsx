'use client'

import { useEffect, useState } from 'react'

import './Countdown.scss'

const URGENT_SECONDS = 10

type Props = {
  /** As received from the server, on each new state. */
  secondsLeft: number
  duration: number
}

/** Time left to answer. Only a display: the server decides when the time is up. */
export function Countdown({ secondsLeft, duration }: Props) {
  const [clock, setClock] = useState({ secondsLeft, elapsed: 0 })

  useEffect(() => {
    const start = performance.now()
    const timer = setInterval(
      () => setClock({ secondsLeft, elapsed: (performance.now() - start) / 1000 }),
      200,
    )
    return () => clearInterval(timer)
  }, [secondsLeft])

  // The clock restarts on each new value from the server.
  const elapsed = clock.secondsLeft === secondsLeft ? clock.elapsed : 0
  const exactLeft = Math.max(0, secondsLeft - elapsed)
  const left = Math.ceil(exactLeft)

  return (
    <div className={`countdown${left <= URGENT_SECONDS ? ' countdown--urgent' : ''}`}>
      <span className="countdown__track" aria-hidden="true">
        <span
          className="countdown__bar"
          style={{ transform: `scaleX(${Math.min(1, exactLeft / duration)})` }}
        />
      </span>
      <span className="countdown__seconds" role="timer">
        {left} s
      </span>
    </div>
  )
}
