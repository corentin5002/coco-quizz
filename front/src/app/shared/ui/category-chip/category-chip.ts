import {NgTemplateOutlet}                   from '@angular/common'
import {booleanAttribute, Component, input} from '@angular/core'
import {SvgChevron}                         from '../../svg/chevron/chevron'

@Component({
  imports: [NgTemplateOutlet, SvgChevron],
  selector: 'category-chip',
  styleUrl: './category-chip.scss',
  templateUrl: './category-chip.html',
})
export class CategoryChip {
  readonly label = input.required<string>();
  readonly color = input.required<string>();

  readonly href = input<string>();

  readonly showChevron = input(false, {transform: booleanAttribute});

  readonly size = input<'md' | 'sm'>('md');
}
