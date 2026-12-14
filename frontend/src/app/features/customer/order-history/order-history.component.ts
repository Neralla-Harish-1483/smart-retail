import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { Order } from '../../../models';
import { StoreContextService } from '../../../core/services/store-context.service';
import { OrderService } from '../../../core/services/order.service';
import { CustomerIdentityService } from '../../../core/services/customer-identity.service';
import { ToastService } from '../../../core/services/ui.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { TranslatePipe } from '../../../core/i18n/i18n.pipes';
import { InrPipe, WhenPipe } from '../../../shared/pipes/format.pipes';
import { StatusBadgeComponent } from '../../../shared/components/status-badge.component';
import { EmptyStateComponent } from '../../../shared/components/feedback.components';
import { ModalComponent } from '../../../shared/components/modal.component';
import { OrderSummaryComponent } from '../../../shared/components/order-summary.component';
import { OrderItemsComponent } from '../../../shared/components/order-items.component';
import { MOBILE_PATTERN } from '../checkout/checkout.component';

@Component({
  selector: 'app-order-history',
  imports: [RouterLink, LucideAngularModule, TranslatePipe, InrPipe, WhenPipe, StatusBadgeComponent,
    EmptyStateComponent, ModalComponent, OrderSummaryComponent, OrderItemsComponent],
  template: `
    <div class="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-8">
      <div class="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="page-title">{{ 'hist.title' | t }}</h1>
          <p class="page-subtitle">{{ 'hist.subtitle' | t }}</p>
        </div>
        <form class="flex w-full gap-2 sm:w-auto" (submit)="$event.preventDefault(); lookup(mobileBox.value)">
          <input #mobileBox class="input sm:w-52" inputmode="numeric" maxlength="10" [placeholder]="'co.mobile' | t" [attr.aria-label]="'hist.lookup' | t" />
          <button class="btn-outline shrink-0" type="submit"><lucide-icon name="search" [size]="16" /> {{ 'hist.find' | t }}</button>
        </form>
      </div>

      @if (orders().length) {
        <div class="space-y-3">
          @for (o of orders(); track o.id) {
            <button class="card block w-full p-4 text-left transition hover:shadow-lift hover:ring-1 hover:ring-primary-200 sm:p-5" (click)="selected.set(o)">
              <div class="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="font-mono font-bold text-slate-900">{{ o.number }}</span>
                    <app-status-badge [status]="o.status" />
                  </div>
                  <div class="mt-1 text-xs text-slate-500">{{ o.createdAt | when }} · {{ 'otype.' + o.orderType | t }}</div>
                </div>
                <div class="text-right">
                  <div class="text-lg font-bold text-slate-900">{{ o.grandTotal | inr }}</div>
                  <app-status-badge [status]="o.paymentStatus" kind="payment" />
                </div>
              </div>
              <div class="mt-3 flex items-center gap-2 overflow-hidden">
                <div class="flex -space-x-2">
                  @for (i of o.items.slice(0, 4); track i.productId) {
                    <span class="flex h-8 w-8 items-center justify-center rounded-full bg-slate-50 text-base ring-2 ring-white">{{ i.emoji }}</span>
                  }
                </div>
                <span class="truncate text-sm text-slate-600">{{ itemNames(o) }}</span>
                <lucide-icon name="chevron-right" [size]="18" class="ml-auto shrink-0 text-slate-300" />
              </div>
            </button>
          }
        </div>
      } @else {
        <div class="card">
          <app-empty-state icon="receipt-text" [title]="'hist.empty' | t" [text]="'hist.emptyText' | t">
            <a [routerLink]="['/shop', ctx.shopId(), 'products']" class="btn-primary">{{ 'store.shopNow' | t }}</a>
          </app-empty-state>
        </div>
      }
    </div>

    <app-modal [open]="!!selected()" [title]="selected()?.number ?? ''" [subtitle]="(selected()?.createdAt | when) ?? ''" (closed)="selected.set(null)">
      @if (selected(); as o) {
        <div class="mb-4 flex flex-wrap gap-2">
          <app-status-badge [status]="o.status" />
          <app-status-badge [status]="o.paymentStatus" kind="payment" />
          <span class="badge bg-slate-100 text-slate-600">{{ 'pay.' + o.paymentMethod | t }}</span>
          <span class="badge bg-slate-100 text-slate-600">{{ 'otype.' + o.orderType | t }}</span>
        </div>
        <app-order-items [items]="o.items" />
        <div class="mt-3 rounded-xl bg-slate-50 p-4"><app-order-summary [totals]="o" [plain]="true" /></div>
      }
    </app-modal>
  `,
})
export class OrderHistoryComponent {
  readonly ctx = inject(StoreContextService);
  private readonly orderService = inject(OrderService);
  private readonly identity = inject(CustomerIdentityService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly selected = signal<Order | null>(null);
  readonly orders = computed(() => this.orderService.byMobiles(this.ctx.shopId(), this.identity.me().mobiles));

  lookup(mobile: string): void {
    const m = mobile.trim();
    if (!MOBILE_PATTERN.test(m)) {
      this.toast.error(this.i18n.t('val.mobile'));
      return;
    }
    this.identity.addMobile(m);
    const n = this.orderService.byMobiles(this.ctx.shopId(), [m]).length;
    if (!n) this.toast.info(this.i18n.t('hist.empty'));
  }

  itemNames(o: Order): string {
    return o.items.map(i => `${this.i18n.name(i)} ×${i.qty}`).join(', ');
  }
}
