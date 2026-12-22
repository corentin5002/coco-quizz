import { Component } from '@angular/core';

const PARTICLE_COUNT = 28;
const COLORS = ['var(--gold-300)', 'var(--gold-400)', 'var(--gold-600)'];

interface Particle {
  x: string;
  y: string;
  size: string;
  color: string;
  duration: string;
}

/** One-shot golden explosion from the center of the parent. Purely decorative. */
@Component({
  selector: 'quizz-particle-burst',
  host: { 'aria-hidden': 'true' },
  styleUrl: './particle-burst.scss',
  template: `
    @for (particle of particles; track $index) {
      <span
        class="particle"
        [style.--x]="particle.x"
        [style.--y]="particle.y"
        [style.--size]="particle.size"
        [style.--duration]="particle.duration"
        [style.background]="particle.color"
      ></span>
    }
  `,
})
export class ParticleBurst {
  protected readonly particles = Array.from({ length: PARTICLE_COUNT }, (_, i): Particle => {
    // Evenly spread around the circle, then slightly shaken to look natural.
    const angle = ((i + Math.random() * 0.8) / PARTICLE_COUNT) * 2 * Math.PI;
    const distance = 70 + Math.random() * 90;
    return {
      // Wider than high: it starts from a wide and flat card.
      x: `${Math.round(Math.cos(angle) * distance * 1.3)}px`,
      y: `${Math.round(Math.sin(angle) * distance * 0.8)}px`,
      size: `${5 + Math.round(Math.random() * 6)}px`,
      color: COLORS[i % COLORS.length],
      duration: `${700 + Math.round(Math.random() * 400)}ms`,
    };
  });
}
