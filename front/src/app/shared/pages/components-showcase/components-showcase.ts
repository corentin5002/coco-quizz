import { Component } from '@angular/core';
import {CategoryChip} from '../../ui/category-chip/category-chip'
import { Button } from '../../ui/buttons/button/button';
import { SvgChevron } from '../../svg/chevron/chevron';

@Component({
  imports: [CategoryChip, Button, SvgChevron],
  selector: 'quizz-components-showcase',
  styleUrl: './components-showcase.scss',
  templateUrl: './components-showcase.html',
})
export class ComponentsShowcase {}
