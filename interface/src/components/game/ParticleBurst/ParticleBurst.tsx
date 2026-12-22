import { type CSSProperties, useState } from 'react'

import './ParticleBurst.scss'

const PARTICLE_COUNT = 28
const COLORS = ['var(--gold-300)', 'var(--gold-400)', 'var(--gold-600)']

/** One-shot golden explosion from the center of the parent. Purely decorative. */
export function ParticleBurst() {
  const [particles] = useState(() => Array.from({ length: PARTICLE_COUNT }, createParticle))

  return (
    <span className="particle-burst" aria-hidden="true">
      {particles.map((style, index) => (
        <span key={index} className="particle-burst__particle" style={style} />
      ))}
    </span>
  )
}

function createParticle(_: unknown, index: number): CSSProperties {
  // Evenly spread around the circle, then slightly shaken to look natural.
  const angle = ((index + Math.random() * 0.8) / PARTICLE_COUNT) * 2 * Math.PI
  const distance = 70 + Math.random() * 90
  return {
    // Wider than high: it starts from a wide and flat card.
    '--x': `${Math.round(Math.cos(angle) * distance * 1.3)}px`,
    '--y': `${Math.round(Math.sin(angle) * distance * 0.8)}px`,
    '--size': `${5 + Math.round(Math.random() * 6)}px`,
    '--duration': `${700 + Math.round(Math.random() * 400)}ms`,
    background: COLORS[index % COLORS.length],
  } as CSSProperties
}
