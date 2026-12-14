import { Component, computed, inject, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { PAYMENT_METHODS } from '../../models';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService, Range, isSale, rangeStart } from '../../core/services/dashboard.service';
import { ProductService } from '../../core/services/product.service';
import { CategoryService } from '../../core/services/category.service';
import { ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { LocalNamePipe, TranslatePipe } from '../../core/i18n/i18n.pipes';
import { round2 } from '../../core/utils/pricing';
import { InrPipe } from '../../shared/pipes/format.pipes';
import { BarChartComponent } from '../../shared/components/bar-chart.component';
import { EmptyStateComponent } from '../../shared/components/feedback.components';
import { downloadCsv } from '../../shared/utils/csv';

const PAY_COLORS: Record<string, string> = { Cash: 'bg-primary-500', UPI: 'bg-accent-500', Online: 'bg-sky-500' };

@Component({
  selector: 'app-reports',
  imports: [LucideAngularModule, TranslatePipe, LocalNamePipe, InrPipe, BarChartComponent, EmptyStateComponent],
  templateUrl: './reports.component.html',
})
export class ReportsComponent {
  private readonly auth = inject(AuthService);
  private readonly dash = inject(DashboardService);
  private readonly products = inject(ProductService);
  private readonly categories = inject(CategoryService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly payColors = PAY_COLORS;
  readonly range = signal<Range>('week');
  readonly ranges: { key: Range; label: string }[] = [
    { key: 'today', label: 'rep.daily' }, { key: 'week', label: 'rep.weekly' }, { key: 'month', label: 'rep.monthly' },
  ];

  private readonly sales = computed(() => this.dash.ordersIn(this.auth.shopId(), rangeStart(this.range())).filter(isSale));
  readonly series = computed(() => this.dash.series(this.auth.shopId(), this.range()));

  readonly summary = computed(() => {
    const s = this.sales();
    const revenue = round2(s.reduce((a, o) => a + o.grandTotal, 0));
    return {
      revenue,
      orders: s.length,
      items: s.reduce((a, o) => a + o.items.reduce((b, i) => b + i.qty, 0), 0),
      tax: round2(s.reduce((a, o) => a + o.tax, 0)),
      avg: s.length ? round2(revenue / s.length) : 0,
    };
  });

  readonly productWise = computed(() => this.dash.topProducts(this.auth.shopId(), rangeStart(this.range()), 1000));

  readonly categoryWise = computed(() => {
    const map = new Map<string, number>();
    for (const p of this.productWise()) {
      const key = p.category?.id ?? '—';
      map.set(key, (map.get(key) ?? 0) + p.revenue);
    }
    const total = [...map.values()].reduce((a, b) => a + b, 0) || 1;
    return [...map.entries()]
      .map(([id, revenue]) => ({ category: this.categories.get(id), revenue: round2(revenue), share: Math.round((revenue / total) * 100) }))
      .sort((a, b) => b.revenue - a.revenue);
  });

  readonly paymentWise = computed(() => {
    const total = this.summary().revenue || 1;
    return PAYMENT_METHODS.map(m => {
      const os = this.sales().filter(o => o.paymentMethod === m);
      const amount = round2(os.reduce((a, o) => a + o.grandTotal, 0));
      return { method: m, orders: os.length, amount, share: Math.round((amount / total) * 100) };
    });
  });

  readonly stock = computed(() => this.products.list(this.auth.shopId())
    .map(p => ({ p, value: round2(p.purchasePrice * Math.max(0, p.stock)), category: this.categories.get(p.categoryId) }))
    .sort((a, b) => b.value - a.value));
  readonly stockTotal = computed(() => round2(this.stock().reduce((a, s) => a + s.value, 0)));

  private label(): string { return `${this.auth.shopId()}-${this.range()}-${new Date().toISOString().slice(0, 10)}`; }
  private done(): void { this.toast.success(this.i18n.t('rep.exported')); }

  exportSales(): void {
    downloadCsv(`sales-${this.label()}.csv`, ['Period', 'Revenue'], this.series().map(s => [s.date.toLocaleString('en-IN'), s.value]));
    this.done();
  }
  exportProducts(): void {
    downloadCsv(`product-sales-${this.label()}.csv`, ['Product', 'Category', 'Qty sold', 'Revenue'],
      this.productWise().map(p => [p.name, p.category?.name ?? '', p.qty, p.revenue]));
    this.done();
  }
  exportCategories(): void {
    downloadCsv(`category-sales-${this.label()}.csv`, ['Category', 'Revenue', 'Share %'],
      this.categoryWise().map(c => [c.category?.name ?? '—', c.revenue, c.share]));
    this.done();
  }
  exportPayments(): void {
    downloadCsv(`payment-sales-${this.label()}.csv`, ['Method', 'Orders', 'Amount', 'Share %'],
      this.paymentWise().map(p => [p.method, p.orders, p.amount, p.share]));
    this.done();
  }
  exportStock(): void {
    downloadCsv(`stock-${this.auth.shopId()}-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Product', 'SKU', 'Category', 'Stock', 'Unit', 'Min stock', 'Cost price', 'Stock value'],
      this.stock().map(s => [s.p.name, s.p.sku, s.category?.name ?? '', s.p.stock, s.p.unit, s.p.minStock, s.p.purchasePrice, s.value]));
    this.done();
  }
}
