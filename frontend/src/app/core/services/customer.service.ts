import { Injectable, inject } from '@angular/core';
import { CustomerSummary } from '../../models';
import { OrderService } from './order.service';

@Injectable({ providedIn: 'root' })
export class CustomerService {
  private readonly orders = inject(OrderService);

  /** GET /shops/{shopId}/customers – derived from orders, grouped by mobile. */
  list(shopId: string): CustomerSummary[] {
    const map = new Map<string, CustomerSummary>();
    for (const o of this.orders.list(shopId)) {
      if (!o.mobile) continue;
      let c = map.get(o.mobile);
      if (!c) {
        c = { mobile: o.mobile, name: o.customerName, totalOrders: 0, totalAmount: 0, lastPurchase: o.createdAt, orders: [] };
        map.set(o.mobile, c);
      }
      c.orders.push(o);
      c.totalOrders++;
      if (o.status !== 'Cancelled') c.totalAmount += o.grandTotal;
      if (o.createdAt > c.lastPurchase) { c.lastPurchase = o.createdAt; c.name = o.customerName; }
    }
    return [...map.values()].sort((a, b) => b.lastPurchase.localeCompare(a.lastPurchase));
  }
}
