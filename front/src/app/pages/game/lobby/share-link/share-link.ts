import { Component, input, signal } from '@angular/core';
import { Button } from '../../../../shared/ui/buttons/button/button';
import { TextInput } from '../../../../shared/ui/text-input/text-input';

@Component({
  imports: [Button, TextInput],
  selector: 'quizz-share-link',
  styleUrl: './share-link.scss',
  templateUrl: './share-link.html',
})
export class ShareLink {
  readonly link = input.required<string>();

  /** The native share sheet lists WhatsApp, Snapchat… It only exists over HTTPS, mostly on phones. */
  protected readonly canShare = 'share' in navigator;
  protected readonly isCopied = signal(false);

  protected async share(): Promise<void> {
    try {
      await navigator.share({ title: 'Quizz', text: 'Rejoins ma partie !', url: this.link() });
    } catch {
      // The player closed the share sheet.
    }
  }

  protected async copy(field: HTMLInputElement): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.link());
    } catch {
      // navigator.clipboard does not exist over plain HTTP, e.g. on the local network.
      field.select();
      if (!document.execCommand('copy')) return;
    }
    this.isCopied.set(true);
    setTimeout(() => this.isCopied.set(false), 2000);
  }
}
