import { Component, input } from '@angular/core';
import { OrderItem } from '../../models';
import { LocalNamePipe, TranslatePipe } from '../../core/i18n/i18n.pipes';
import { finalUnitPrice } from '../../core/utils/pricing';
import { InrPipe } from '../pipes/format.pipes';

/** Read-only list of an order's items (customer & owner views). */
@Component({
  selector: 'app-order-items',
  imports: [LocalNamePipe, TranslatePipe, InrPipe],
  template: `
    <ul class="divide-y divide-slate-100">
      @for (i of items(); track i.productId) {
        <li class="flex items-center gap-3 py-3 text-sm">
          <span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-xl">{{ i.emoji }}</span>
          <span class="min-w-0 flex-1">
            <span class="block truncate font-medium text-slate-800">{{ i | localName }}</span>
            <span class="text-xs text-slate-500">{{ i.qty }} {{ 'unit.' + i.unit | t }} × {{ unit(i) | inr }}</span>
          </span>
          <span class="font-semibold text-slate-800">{{ unit(i) * i.qty | inr }}</span>
        </li>
      }
    </ul>
  `,
})
export class OrderItemsComponent {
  readonly items = input.required<OrderItem[]>();
  unit(i: OrderItem): number { return finalUnitPrice(i.unitPrice, i.discountPct, i.gstPct); }
}
