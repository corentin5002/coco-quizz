import { Component, DestroyRef, ElementRef, inject } from '@angular/core';

/**
 * Styles a native input. The host stays a real `<input>`, so every attribute works as usual.
 * A template reference (`#name`) gives this component: read the field with `name.element`.
 */
@Component({
  selector: 'input[quizzInput]',
  styleUrl: './text-input.scss',
  template: '',
})
export class TextInput {
  readonly element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

  constructor() {
    // The on-screen keyboard shrinks the viewport after the focus, and could cover the field.
    const keepVisible = () => {
      if (document.activeElement === this.element && !this.element.readOnly) {
        this.element.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    };
    window.visualViewport?.addEventListener('resize', keepVisible);
    inject(DestroyRef).onDestroy(() =>
      window.visualViewport?.removeEventListener('resize', keepVisible),
    );
  }
}
