import { Injectable, inject } from '@angular/core';
import { Order } from '../../models';
import { round2 } from '../utils/pricing';
import { ACTIVE_STATUSES, OrderService } from './order.service';
import { ProductService } from './product.service';
import { InventoryService } from './inventory.service';
import { CategoryService } from './category.service';

export type Range = 'today' | 'week' | 'month';

export interface SeriesPoint { label: string; value: number; date: Date; }

const DAY = 86_400_000;

export function startOfDay(d = new Date()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function rangeStart(range: Range): Date {
  const today = startOfDay();
  if (range === 'today') return today;
  return new Date(today.getTime() - (range === 'week' ? 6 : 29) * DAY);
}

export const isSale = (o: Order) => o.status !== 'Cancelled';

@Injectable({ providedIn: 'root' })
export class DashboardService {
  private readonly orders = inject(OrderService);
  private readonly products = inject(ProductService);
  private readonly inventory = inject(InventoryService);
  private readonly categories = inject(CategoryService);

  ordersIn(shopId: string, from: Date, to?: Date): Order[] {
    const f = from.toISOString();
    const t = to?.toISOString();
    return this.orders.list(shopId).filter(o => o.createdAt >= f && (!t || o.createdAt < t));
  }

  summary(shopId: string, range: Range) {
    const inRange = this.ordersIn(shopId, rangeStart(range));
    const sales = inRange.filter(isSale);
    const todays = this.ordersIn(shopId, startOfDay()).filter(isSale);
    const all = this.orders.list(shopId);
    const revenue = round2(sales.reduce((s, o) => s + o.grandTotal, 0));
    return {
      todaySales: round2(todays.reduce((s, o) => s + o.grandTotal, 0)),
      todayOrders: todays.length,
      orders: inRange.length,
      revenue,
      avgOrder: sales.length ? round2(revenue / sales.length) : 0,
      pending: all.filter(o => ACTIVE_STATUSES.includes(o.status)).length,
      products: this.products.list(shopId).length,
      lowStock: this.inventory.lowStock(shopId).length,
      unpaid: all.filter(o => o.paymentStatus === 'Pending' && o.status !== 'Cancelled').length,
    };
  }

  /** Daily revenue buckets for the range (hourly for "today"). */
  series(shopId: string, range: Range): SeriesPoint[] {
    const sales = this.ordersIn(shopId, rangeStart(range)).filter(isSale);
    if (range === 'today') {
      const pts: SeriesPoint[] = [];
      const base = startOfDay();
      for (let h = 8; h <= 22; h += 2) {
        const from = new Date(base.getTime() + h * 3_600_000);
        const to = new Date(from.getTime() + 2 * 3_600_000);
        const value = sales.filter(o => new Date(o.createdAt) >= from && new Date(o.createdAt) < to)
          .reduce((s, o) => s + o.grandTotal, 0);
        pts.push({ label: `${h % 12 || 12}${h < 12 ? 'a' : 'p'}`, value: round2(value), date: from });
      }
      return pts;
    }
    const days = range === 'week' ? 7 : 30;
    const start = rangeStart(range).getTime();
    const buckets = Array.from({ length: days }, (_, i) => ({ date: new Date(start + i * DAY), value: 0 }));
    for (const o of sales) {
      const idx = Math.floor((startOfDay(new Date(o.createdAt)).getTime() - start) / DAY);
      if (idx >= 0 && idx < days) buckets[idx].value += o.grandTotal;
    }
    return buckets.map(b => ({
      date: b.date,
      value: round2(b.value),
      label: range === 'week'
        ? b.date.toLocaleDateString('en-IN', { weekday: 'short' })
        : String(b.date.getDate()),
    }));
  }

  topProducts(shopId: string, from: Date, limit = 5) {
    const map = new Map<string, { productId: string; name: string; nameTe?: string; emoji: string; qty: number; revenue: number }>();
    for (const o of this.ordersIn(shopId, from).filter(isSale)) {
      for (const i of o.items) {
        const e = map.get(i.productId) ?? { productId: i.productId, name: i.name, nameTe: i.nameTe, emoji: i.emoji, qty: 0, revenue: 0 };
        e.qty += i.qty;
        e.revenue += i.unitPrice * i.qty * (1 - i.discountPct / 100) * (1 + i.gstPct / 100);
        map.set(i.productId, e);
      }
    }
    return [...map.values()]
      .map(e => ({ ...e, revenue: round2(e.revenue), category: this.categoryOf(e.productId) }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, limit);
  }

  private categoryOf(productId: string) {
    const p = this.products.get(productId);
    return p ? this.categories.get(p.categoryId) : undefined;
  }
}
