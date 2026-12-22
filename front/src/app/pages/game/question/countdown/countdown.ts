import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';

const URGENT_SECONDS = 10;

/** Time left to answer. Only a display: the server decides when the time is up. */
@Component({
  selector: 'quizz-countdown',
  host: { '[class.countdown--urgent]': 'left() <= urgentSeconds' },
  styleUrl: './countdown.scss',
  template: `
    <span class="countdown__track" aria-hidden="true">
      <span class="countdown__bar" [style.transform]="'scaleX(' + share() + ')'"></span>
    </span>
    <span class="countdown__seconds" role="timer">{{ left() }} s</span>
  `,
})
export class Countdown {
  /** As received from the server, on each new state. */
  readonly secondsLeft = input.required<number>();
  readonly duration = input.required<number>();

  protected readonly urgentSeconds = URGENT_SECONDS;
  private readonly now = signal(performance.now());
  /** On the clock of this phone. */
  private readonly end = computed(() => performance.now() + this.secondsLeft() * 1000);
  // `now` can be slightly older than `end`: never show more than what the server said.
  private readonly exactLeft = computed(() =>
    Math.min(this.secondsLeft(), Math.max(0, (this.end() - this.now()) / 1000)),
  );

  protected readonly left = computed(() => Math.ceil(this.exactLeft()));
  protected readonly share = computed(() => Math.min(1, this.exactLeft() / this.duration()));

  constructor() {
    const timer = setInterval(() => this.now.set(performance.now()), 200);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }
}
