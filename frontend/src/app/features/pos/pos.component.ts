import { Component, computed, inject, signal, viewChild } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { Order, PAYMENT_METHODS, PaymentMethod, Product } from '../../models';
import { AuthService } from '../../core/services/auth.service';
import { ProductService } from '../../core/services/product.service';
import { CategoryService } from '../../core/services/category.service';
import { OrderService } from '../../core/services/order.service';
import { PaymentService } from '../../core/services/payment.service';
import { ShopService } from '../../core/services/shop.service';
import { ConfirmService, ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { LocalNamePipe, TranslatePipe } from '../../core/i18n/i18n.pipes';
import { calcTotals, finalUnitPrice, round2 } from '../../core/utils/pricing';
import { toItem } from '../../core/services/cart.service';
import { InrPipe } from '../../shared/pipes/format.pipes';
import { SearchBarComponent } from '../../shared/components/search-bar.component';
import { QtyStepperComponent } from '../../shared/components/qty-stepper.component';
import { ProductImageComponent } from '../../shared/components/product-image.component';
import { OrderSummaryComponent } from '../../shared/components/order-summary.component';
import { ReceiptComponent } from '../../shared/components/receipt.component';
import { ModalComponent } from '../../shared/components/modal.component';
import { EmptyStateComponent } from '../../shared/components/feedback.components';

interface BillLine { product: Product; qty: number; }

@Component({
  selector: 'app-pos',
  imports: [LucideAngularModule, TranslatePipe, LocalNamePipe, InrPipe, SearchBarComponent, QtyStepperComponent,
    ProductImageComponent, OrderSummaryComponent, ReceiptComponent, ModalComponent, EmptyStateComponent],
  templateUrl: './pos.component.html',
})
export class PosComponent {
  private readonly auth = inject(AuthService);
  private readonly products = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly orders = inject(OrderService);
  private readonly payments = inject(PaymentService);
  private readonly shops = inject(ShopService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  private readonly searchBar = viewChild(SearchBarComponent);

  readonly methods = PAYMENT_METHODS;
  readonly q = signal('');
  readonly category = signal('');
  readonly lines = signal<BillLine[]>([]);
  readonly extraDiscount = signal(0);
  readonly method = signal<PaymentMethod>('Cash');
  readonly cashReceived = signal<number | null>(null);
  readonly customerName = signal('');
  readonly mobile = signal('');
  readonly processing = signal(false);
  readonly lastOrder = signal<Order | null>(null);
  readonly showBill = signal(false); // mobile: toggle bill panel

  readonly categories = computed(() => this.categoryService.list(this.auth.shopId()).filter(c => c.active));
  readonly settings = computed(() => this.shops.getSettings(this.auth.shopId()));
  readonly catalogue = computed(() => {
    const q = this.q().trim().toLowerCase();
    return this.products.list(this.auth.shopId())
      .filter(p => p.active && (!this.category() || p.categoryId === this.category()) &&
        (!q || p.name.toLowerCase().includes(q) || p.sku.includes(q) || (p.nameTe ?? '').includes(q)))
      .sort((a, b) => b.soldCount - a.soldCount);
  });
  readonly totals = computed(() => calcTotals(this.lines().map(l => toItem(l.product, l.qty)), this.extraDiscount()));
  readonly itemCount = computed(() => this.lines().reduce((s, l) => s + l.qty, 0));
  readonly change = computed(() => round2((this.cashReceived() ?? 0) - this.totals().grandTotal));
  readonly quickCash = computed(() => {
    const t = this.totals().grandTotal;
    return [...new Set([Math.ceil(t), Math.ceil(t / 50) * 50, Math.ceil(t / 100) * 100, Math.ceil(t / 500) * 500])].filter(v => v > 0).slice(0, 4);
  });
  readonly canCharge = computed(() => this.lines().length > 0 && !this.processing() &&
    (this.method() !== 'Cash' || this.cashReceived() == null || this.change() >= 0) &&
    (!this.mobile() || /^[6-9]\d{9}$/.test(this.mobile())));

  price(p: Product): number { return finalUnitPrice(p.sellingPrice, p.discountPct, p.gstPct); }
  qtyOf(id: string): number { return this.lines().find(l => l.product.id === id)?.qty ?? 0; }

  add(p: Product): void {
    if (p.stock <= 0) { this.toast.warning(this.i18n.t('common.outOfStock')); return; }
    const current = this.qtyOf(p.id);
    if (current >= p.stock) { this.toast.warning(this.i18n.t('store.maxStock', { n: p.stock })); return; }
    this.setQty(p, current + 1);
  }

  setQty(p: Product, qty: number): void {
    const q = Math.max(0, Math.min(qty, p.stock));
    this.lines.update(ls => {
      const rest = ls.filter(l => l.product.id !== p.id);
      if (q === 0) return rest;
      const idx = ls.findIndex(l => l.product.id === p.id);
      if (idx === -1) return [...ls, { product: p, qty: q }];
      const copy = [...ls]; copy[idx] = { product: p, qty: q }; return copy;
    });
  }

  /** Enter in the search box: exact barcode adds the product directly (scanner-friendly). */
  scan(code: string): void {
    const c = code.trim();
    if (!c) return;
    const p = this.products.findBySku(this.auth.shopId(), c);
    if (p) {
      this.add(p);
      this.q.set('');
      return;
    }
    const matches = this.catalogue();
    if (matches.length === 1) { this.add(matches[0]); this.q.set(''); return; }
    if (/^\d{6,}$/.test(c)) this.toast.error(this.i18n.t('pos.notFound', { code: c }));
  }

  setDiscount(e: Event): void {
    const v = Number((e.target as HTMLInputElement).value);
    this.extraDiscount.set(Number.isFinite(v) && v > 0 ? v : 0);
  }
  setCash(e: Event): void {
    const raw = (e.target as HTMLInputElement).value;
    this.cashReceived.set(raw === '' ? null : Math.max(0, Number(raw)));
  }

  async clear(): Promise<void> {
    if (!this.lines().length) return;
    const ok = await this.confirm.ask({ title: this.i18n.t('pos.clearBill'), message: this.i18n.t('cart.clearConfirm'), danger: true, confirmText: this.i18n.t('pos.clearBill') });
    if (ok) this.reset();
  }

  reset(): void {
    this.lines.set([]);
    this.extraDiscount.set(0);
    this.cashReceived.set(null);
    this.customerName.set('');
    this.mobile.set('');
    this.method.set('Cash');
    this.searchBar()?.focus();
  }

  charge(): void {
    if (!this.canCharge()) return;
    this.processing.set(true);
    const total = this.totals().grandTotal;
    this.payments.process(this.method(), total).subscribe(pay => {
      this.orders.place({
        shopId: this.auth.shopId(),
        channel: 'pos',
        customerName: this.customerName().trim() || this.i18n.t('om.walkIn'),
        mobile: this.mobile().trim(),
        orderType: 'Takeaway',
        lines: this.lines().map(l => ({ productId: l.product.id, qty: l.qty })),
        extraDiscount: this.extraDiscount(),
        paymentMethod: this.method(),
        // Counter cash is collected on the spot, so POS sales are paid.
        paymentStatus: 'Paid',
        paymentRef: pay.reference,
        cashReceived: this.method() === 'Cash' ? (this.cashReceived() ?? total) : undefined,
        status: 'Completed',
      }).subscribe({
        next: order => {
          this.processing.set(false);
          this.lastOrder.set(order);
          this.toast.success(this.i18n.t('pos.completed', { no: order.number }));
          this.reset();
        },
        error: () => { this.processing.set(false); this.toast.error(this.i18n.t('cart.stockChanged')); },
      });
    });
  }

  print(): void { setTimeout(() => window.print(), 50); }
}
