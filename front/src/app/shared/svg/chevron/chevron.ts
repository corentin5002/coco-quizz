import { Component } from '@angular/core';

/**
 * Right-pointing chevron icon.
 *
 * Attribute selector: the host element IS the `<svg>`, so no wrapper tag ends up in the DOM
 * and the parent can style it directly (size, color, extra classes).
 *
 * Usage: `<svg svgChevron class="optional-parent-class"></svg>`
 */
@Component({
  selector: 'svg[svgChevron]',
  styleUrl: './chevron.scss',
  host: {
    'viewBox': '0 0 320 512',
    'fill': 'currentColor',
    'aria-hidden': 'true',
    'focusable': 'false',
  },

  template: `
    <svg:path d="M311.1 233.4c12.5 12.5 12.5 32.8 0 45.3l-192 192c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L243.2 256 73.9 86.6c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l192 192z"/>
  `,
})
export class SvgChevron {}
