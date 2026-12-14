import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { DashboardService, Range, rangeStart } from '../../core/services/dashboard.service';
import { OrderService } from '../../core/services/order.service';
import { InventoryService } from '../../core/services/inventory.service';
import { LocalNamePipe, TranslatePipe } from '../../core/i18n/i18n.pipes';
import { InrPipe, WhenPipe } from '../../shared/pipes/format.pipes';
import { BarChartComponent } from '../../shared/components/bar-chart.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { EmptyStateComponent } from '../../shared/components/feedback.components';

export interface StatCard {
  key: string;
  value: string | number;
  hint?: string;
  icon: string;
  tone: 'green' | 'orange' | 'blue' | 'red' | 'violet';
  link: string;
  query?: Record<string, string>;
}

@Component({
  selector: 'app-owner-dashboard',
  imports: [RouterLink, LucideAngularModule, TranslatePipe, LocalNamePipe, InrPipe, WhenPipe, BarChartComponent,
    StatusBadgeComponent, EmptyStateComponent],
  templateUrl: './owner-dashboard.html',
})
export class OwnerDashboardComponent {
  readonly auth = inject(AuthService);
  private readonly dash = inject(DashboardService);
  private readonly orders = inject(OrderService);
  private readonly inventory = inject(InventoryService);
  private readonly inr = new InrPipe();

  readonly range = signal<Range>('week');
  readonly ranges: { key: Range; label: string }[] = [
    { key: 'today', label: 'common.today' },
    { key: 'week', label: 'rep.last7' },
    { key: 'month', label: 'rep.last30' },
  ];

  readonly rangeLabel = computed(() => this.ranges.find(r => r.key === this.range())!.label);
  readonly summary = computed(() => this.dash.summary(this.auth.shopId(), this.range()));
  readonly series = computed(() => this.dash.series(this.auth.shopId(), this.range()));
  readonly recent = computed(() => this.orders.list(this.auth.shopId()).slice(0, 6));
  readonly top = computed(() => this.dash.topProducts(this.auth.shopId(), rangeStart(this.range()), 5));
  readonly topMax = computed(() => Math.max(1, ...this.top().map(t => t.qty)));
  readonly lowStock = computed(() => this.inventory.lowStock(this.auth.shopId()).slice(0, 5));
  readonly firstName = computed(() => (this.auth.user()?.name ?? '').split(' ')[0]);

  readonly stats = computed<StatCard[]>(() => {
    const s = this.summary();
    const cards: StatCard[] = [
      { key: 'dash.todaySales', value: this.inr.transform(s.todaySales), hint: 'dash.ordersToday', icon: 'indian-rupee', tone: 'green', link: '/owner/reports' },
      { key: 'dash.totalOrders', value: s.orders, icon: 'shopping-cart', tone: 'blue', link: '/owner/orders' },
      { key: 'dash.pendingOrders', value: s.pending, hint: 'dash.needsAction', icon: 'clock', tone: 'orange', link: '/owner/orders', query: { status: 'active' } },
      { key: 'dash.totalProducts', value: s.products, icon: 'package', tone: 'violet', link: '/owner/products' },
      { key: 'dash.lowStock', value: s.lowStock, hint: 'dash.reorder', icon: 'triangle-alert', tone: 'red', link: '/owner/inventory', query: { filter: 'low' } },
      { key: 'dash.revenue', value: this.inr.transform(s.revenue), hint: 'dash.avgOrder', icon: 'trending-up', tone: 'green', link: '/owner/reports' },
    ];
    return cards;
  });

  readonly tones: Record<StatCard['tone'], string> = {
    green: 'bg-primary-50 text-primary-600',
    orange: 'bg-accent-50 text-accent-600',
    blue: 'bg-sky-50 text-sky-600',
    red: 'bg-red-50 text-red-600',
    violet: 'bg-violet-50 text-violet-600',
  };
}
