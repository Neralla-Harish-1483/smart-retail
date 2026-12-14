import { Component, input } from '@angular/core';
import { StockMovementType } from '../../models';
import { TranslatePipe } from '../../core/i18n/i18n.pipes';

const TONE: Record<StockMovementType, string> = {
  IN: 'bg-primary-50 text-primary-700',
  OUT: 'bg-red-50 text-red-700',
  ADJUST: 'bg-sky-50 text-sky-700',
  SALE: 'bg-accent-50 text-accent-700',
  RETURN: 'bg-violet-50 text-violet-700',
};

@Component({
  selector: 'app-movement-badge',
  imports: [TranslatePipe],
  template: `<span class="badge {{ tone[type()] }}">{{ 'mv.' + type() | t }}</span>`,
})
export class MovementBadgeComponent {
  readonly type = input.required<StockMovementType>();
  readonly tone = TONE;
}
