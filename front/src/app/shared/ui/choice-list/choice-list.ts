import { Component, input, model } from '@angular/core';

export interface Choice<T> {
  value: T;
  label: string;
  hint: string;
}

let nextId = 0;

/** Pick one item among a few, as large touch targets. */
@Component({
  selector: 'quizz-choice-list',
  styleUrl: './choice-list.scss',
  templateUrl: './choice-list.html',
})
export class ChoiceList<T> {
  readonly legend = input.required<string>();
  readonly choices = input.required<readonly Choice<T>[]>();
  readonly value = model<T | null>(null);

  protected readonly groupName = `choice-list-${nextId++}`;
}
