import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { ORDER_STATUSES, Order, OrderStatus, PAYMENT_METHODS, PaymentMethod } from '../../models';
import { AuthService } from '../../core/services/auth.service';
import { ACTIVE_STATUSES, NEXT_STATUS, OrderService } from '../../core/services/order.service';
import { ShopService } from '../../core/services/shop.service';
import { ConfirmService, ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/i18n.pipes';
import { InrPipe, WhenPipe } from '../../shared/pipes/format.pipes';
import { DataTableComponent } from '../../shared/components/data-table.component';
import { PaginationComponent, paginate } from '../../shared/components/pagination.component';
import { SearchBarComponent } from '../../shared/components/search-bar.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { ModalComponent } from '../../shared/components/modal.component';
import { OrderItemsComponent } from '../../shared/components/order-items.component';
import { OrderSummaryComponent } from '../../shared/components/order-summary.component';
import { ReceiptComponent } from '../../shared/components/receipt.component';
import { EmptyStateComponent } from '../../shared/components/feedback.components';

type StatusFilter = '' | 'active' | OrderStatus;

@Component({
  selector: 'app-orders',
  imports: [LucideAngularModule, TranslatePipe, InrPipe, WhenPipe, DataTableComponent, PaginationComponent,
    SearchBarComponent, StatusBadgeComponent, ModalComponent, OrderItemsComponent, OrderSummaryComponent,
    ReceiptComponent, EmptyStateComponent],
  templateUrl: './orders.component.html',
})
export class OrdersComponent {
  private readonly auth = inject(AuthService);
  private readonly orders = inject(OrderService);
  private readonly shops = inject(ShopService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly statuses = ORDER_STATUSES;
  readonly methods = PAYMENT_METHODS;
  readonly next = NEXT_STATUS;

  readonly q = signal('');
  readonly status = signal<StatusFilter>('');
  readonly payment = signal<'' | PaymentMethod>('');
  readonly channel = signal<'' | 'qr' | 'pos'>('');
  readonly page = signal(1);
  readonly pageSize = 10;
  readonly openId = signal<string | null>(null);
  readonly showReceipt = signal(false);
  readonly busy = signal(false);

  readonly all = computed(() => this.orders.list(this.auth.shopId()));
  readonly counts = computed(() => {
    const c: Record<string, number> = { '': this.all().length, active: 0 };
    for (const o of this.all()) {
      c[o.status] = (c[o.status] ?? 0) + 1;
      if (ACTIVE_STATUSES.includes(o.status)) c['active']++;
    }
    return c;
  });
  readonly filtered = computed(() => {
    const q = this.q().trim().toLowerCase();
    const s = this.status();
    return this.all().filter(o =>
      (!q || o.number.toLowerCase().includes(q) || o.customerName.toLowerCase().includes(q) || o.mobile.includes(q)) &&
      (!s || (s === 'active' ? ACTIVE_STATUSES.includes(o.status) : o.status === s)) &&
      (!this.payment() || o.paymentMethod === this.payment()) &&
      (!this.channel() || o.channel === this.channel()));
  });
  readonly paged = computed(() => paginate(this.filtered(), this.page(), this.pageSize));
  readonly selected = computed(() => this.openId() ? this.orders.get(this.openId()!) ?? null : null);
  readonly settings = computed(() => this.shops.getSettings(this.auth.shopId()));

  readonly tabs: { key: StatusFilter; label: string }[] = [
    { key: '', label: 'common.all' },
    { key: 'active', label: 'dash.pendingOrders' },
    ...ORDER_STATUSES.map(s => ({ key: s as StatusFilter, label: 'status.' + s })),
  ];

  constructor() {
    const p = inject(ActivatedRoute).snapshot.queryParamMap;
    const s = p.get('status');
    if (s) this.status.set(s as StatusFilter);
    const open = p.get('open');
    if (open) this.openId.set(open);
  }

  setFilter<T>(sig: { set(v: T): void }, v: T): void { sig.set(v); this.page.set(1); }

  open(o: Order): void { this.openId.set(o.id); this.showReceipt.set(false); }

  advance(o: Order): void {
    const to = NEXT_STATUS[o.status];
    if (!to) return;
    this.setStatus(o, to);
  }

  async cancel(o: Order): Promise<void> {
    const ok = await this.confirm.ask({
      title: this.i18n.t('om.cancelOrder'), message: this.i18n.t('om.cancelConfirm', { no: o.number }),
      confirmText: this.i18n.t('om.cancelOrder'), cancelText: this.i18n.t('common.close'), danger: true,
    });
    if (ok) this.setStatus(o, 'Cancelled');
  }

  markPaid(o: Order): void {
    this.busy.set(true);
    this.orders.markPaid(o.id).subscribe(() => { this.busy.set(false); this.toast.success(this.i18n.t('paystatus.Paid')); });
  }

  print(): void {
    this.showReceipt.set(true);
    setTimeout(() => window.print(), 100);
  }

  private setStatus(o: Order, to: OrderStatus): void {
    this.busy.set(true);
    this.orders.updateStatus(o.id, to).subscribe(() => {
      this.busy.set(false);
      this.toast.success(this.i18n.t('om.statusUpdated', { no: o.number, s: this.i18n.t('status.' + to) }));
    });
  }
}
