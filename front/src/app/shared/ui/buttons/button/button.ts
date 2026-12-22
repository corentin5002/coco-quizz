import { Component, ElementRef, inject, input } from '@angular/core';

@Component({
  selector: 'button[quizzButton], a[quizzButton]',
  host: {
    class: 'quizz-button',
    '[class.quizz-button--sm]': "size() === 'sm'",
    '[class.quizz-button--secondary]': "variant() === 'secondary'",
    '[class.quizz-button--ghost]': "variant() === 'ghost'",
    '[attr.type]': 'isNativeButton ? type() : null',
  },
  styleUrl: './button.scss',
  templateUrl: './button.html',
})
export class Button {
  readonly variant = input<'primary' | 'secondary' | 'ghost'>('primary');
  readonly size = input<'md' | 'sm'>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');

  protected readonly isNativeButton =
    inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.tagName === 'BUTTON';
}
