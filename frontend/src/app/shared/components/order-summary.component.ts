import { Component, input } from '@angular/core';
import { Totals } from '../../models';
import { TranslatePipe } from '../../core/i18n/i18n.pipes';
import { InrPipe } from '../pipes/format.pipes';

/** Subtotal / discount / GST / grand total block used by cart, checkout and POS. */
@Component({
  selector: 'app-order-summary',
  imports: [TranslatePipe, InrPipe],
  template: `
    <div [class]="plain() ? '' : 'card p-5'">
      @if (!plain()) { <h2 class="mb-4 font-semibold text-slate-900">{{ 'cart.summary' | t }}</h2> }
      <dl class="space-y-2.5 text-sm">
        <div class="flex justify-between text-slate-600"><dt>{{ 'cart.subtotal' | t }}</dt><dd class="font-medium text-slate-800">{{ totals().subtotal | inr: true }}</dd></div>
        @if (totals().discount > 0) {
          <div class="flex justify-between text-slate-600"><dt>{{ 'cart.discount' | t }}</dt><dd class="font-medium text-accent-600">−{{ totals().discount | inr: true }}</dd></div>
        }
        <div class="flex justify-between text-slate-600"><dt>{{ 'cart.tax' | t }}</dt><dd class="font-medium text-slate-800">{{ totals().tax | inr: true }}</dd></div>
        <div class="flex items-baseline justify-between border-t border-dashed border-slate-200 pt-3">
          <dt class="font-semibold text-slate-900">{{ 'cart.grandTotal' | t }}</dt>
          <dd class="text-xl font-extrabold text-primary-700">{{ totals().grandTotal | inr: true }}</dd>
        </div>
      </dl>
    </div>
  `,
})
export class OrderSummaryComponent {
  readonly totals = input.required<Totals>();
  readonly plain = input(false);
}
