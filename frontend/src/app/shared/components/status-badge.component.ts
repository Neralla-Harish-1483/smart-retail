import { Component, computed, input } from '@angular/core';
import { OrderStatus, PaymentStatus } from '../../models';
import { TranslatePipe } from '../../core/i18n/i18n.pipes';

const ORDER: Record<OrderStatus, string> = {
  New: 'bg-sky-50 text-sky-700 ring-sky-200',
  Accepted: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  Preparing: 'bg-accent-50 text-accent-700 ring-accent-200',
  Ready: 'bg-amber-50 text-amber-700 ring-amber-200',
  Completed: 'bg-primary-50 text-primary-700 ring-primary-200',
  Cancelled: 'bg-red-50 text-red-700 ring-red-200',
};
const PAY: Record<PaymentStatus, string> = {
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  Paid: 'bg-primary-50 text-primary-700 ring-primary-200',
  Refunded: 'bg-slate-100 text-slate-600 ring-slate-200',
};

@Component({
  selector: 'app-status-badge',
  imports: [TranslatePipe],
  template: `<span class="badge ring-1 ring-inset {{ cls() }}"><span class="h-1.5 w-1.5 rounded-full bg-current opacity-70"></span>{{ key() | t }}</span>`,
})
export class StatusBadgeComponent {
  readonly status = input.required<OrderStatus | PaymentStatus>();
  readonly kind = input<'order' | 'payment'>('order');
  readonly cls = computed(() => this.kind() === 'order'
    ? ORDER[this.status() as OrderStatus] : PAY[this.status() as PaymentStatus]);
  readonly key = computed(() => (this.kind() === 'order' ? 'status.' : 'paystatus.') + this.status());
}
