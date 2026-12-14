import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { StoreContextService } from '../../../core/services/store-context.service';
import { OrderService } from '../../../core/services/order.service';
import { TranslatePipe } from '../../../core/i18n/i18n.pipes';
import { WhenPipe } from '../../../shared/pipes/format.pipes';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { OrderSummaryComponent } from '../../../shared/components/order-summary.component';
import { EmptyStateComponent } from '../../../shared/components/feedback.components';
import { OrderItemsComponent } from '../../../shared/components/order-items.component';

@Component({
  selector: 'app-order-confirmation',
  imports: [RouterLink, LucideAngularModule, TranslatePipe, WhenPipe, StatusBadgeComponent,
    OrderSummaryComponent, EmptyStateComponent, OrderItemsComponent],
  template: `
    <div class="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-12">
      @if (order(); as o) {
        <div class="card overflow-hidden animate-slide-up">
          <div class="relative bg-gradient-to-br from-primary-600 to-primary-800 px-6 py-10 text-center text-white">
            <div class="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white text-primary-600 shadow-lg ring-8 ring-white/20">
              <lucide-icon name="check" [size]="34" [strokeWidth]="3" />
            </div>
            <h1 class="mt-5 text-2xl font-extrabold">{{ 'conf.title' | t }}</h1>
            <p class="mx-auto mt-2 max-w-sm text-sm text-primary-50/90">{{ 'conf.text' | t: { name: o.customerName } }}</p>
            <div class="mx-auto mt-6 w-fit rounded-2xl bg-white/10 px-6 py-3 ring-1 ring-white/20">
              <div class="text-xs uppercase tracking-wider text-primary-100">{{ 'conf.orderNo' | t }}</div>
              <div class="font-mono text-3xl font-bold tracking-wider">{{ o.number }}</div>
            </div>
          </div>

          <div class="grid grid-cols-2 gap-4 border-b border-slate-100 p-6 text-sm sm:grid-cols-4">
            <div><div class="text-xs text-slate-500">{{ 'common.date' | t }}</div><div class="mt-1 font-medium">{{ o.createdAt | when }}</div></div>
            <div><div class="text-xs text-slate-500">{{ 'co.orderType' | t }}</div><div class="mt-1 font-medium">{{ 'otype.' + o.orderType | t }}</div></div>
            <div><div class="text-xs text-slate-500">{{ 'conf.paymentStatus' | t }}</div><div class="mt-1"><app-status-badge [status]="o.paymentStatus" kind="payment" /></div>
              <div class="mt-1 text-xs text-slate-500">{{ 'pay.' + o.paymentMethod | t }}</div></div>
            <div><div class="text-xs text-slate-500">{{ 'conf.orderStatus' | t }}</div><div class="mt-1"><app-status-badge [status]="o.status" /></div></div>
          </div>

          <div class="p-6">
            <h2 class="mb-1 font-semibold text-slate-900">{{ 'conf.purchased' | t }}</h2>
            <app-order-items [items]="o.items" />
            <div class="mt-3 rounded-xl bg-slate-50 p-4"><app-order-summary [totals]="o" [plain]="true" /></div>
            @if (o.paymentRef) { <p class="mt-3 text-xs text-slate-400">{{ 'om.ref' | t }}: {{ o.paymentRef }} · {{ 'co.demoPayment' | t }}</p> }
          </div>

          <div class="flex flex-col gap-2 border-t border-slate-100 p-6 sm:flex-row">
            <a [routerLink]="['/shop', ctx.shopId(), 'products']" class="btn-primary flex-1">
              <lucide-icon name="shopping-bag" [size]="18" /> {{ 'cart.continue' | t }}
            </a>
            <a [routerLink]="['/shop', ctx.shopId(), 'orders']" class="btn-outline flex-1">{{ 'conf.track' | t }}</a>
          </div>
        </div>
      } @else {
        <div class="card">
          <app-empty-state icon="file-question" [title]="'conf.notFound' | t">
            <a [routerLink]="['/shop', ctx.shopId()]" class="btn-primary">{{ 'common.goHome' | t }}</a>
          </app-empty-state>
        </div>
      }
    </div>
  `,
})
export class OrderConfirmationComponent {
  readonly ctx = inject(StoreContextService);
  private readonly orders = inject(OrderService);
  readonly orderId = input.required<string>();
  readonly order = computed(() => {
    const o = this.orders.get(this.orderId());
    return o && o.shopId === this.ctx.shopId() ? o : null;
  });
}
