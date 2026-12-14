import { Injectable, inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import {
  Order, OrderChannel, OrderItem, OrderStatus, OrderType, PaymentMethod, PaymentStatus,
} from '../../models';
import { calcTotals, uid } from '../utils/pricing';
import { MockDbService } from './mock-db.service';

export interface PlaceOrderInput {
  shopId: string;
  channel: OrderChannel;
  customerName: string;
  mobile: string;
  orderType: OrderType;
  lines: { productId: string; qty: number }[];
  extraDiscount?: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentRef?: string;
  cashReceived?: number;
  status?: OrderStatus;
}

export const ACTIVE_STATUSES: OrderStatus[] = ['New', 'Accepted', 'Preparing', 'Ready'];

/** Next allowed status for the owner's workflow. */
export const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  New: 'Accepted', Accepted: 'Preparing', Preparing: 'Ready', Ready: 'Completed',
};

@Injectable({ providedIn: 'root' })
export class OrderService {
  private readonly db = inject(MockDbService);

  /** GET /shops/{shopId}/orders (newest first) */
  list(shopId: string): Order[] {
    return this.db.db().orders.filter(o => o.shopId === shopId);
  }

  get(id: string): Order | undefined {
    return this.db.db().orders.find(o => o.id === id);
  }

  byMobiles(shopId: string, mobiles: string[]): Order[] {
    const set = new Set(mobiles);
    return this.list(shopId).filter(o => set.has(o.mobile));
  }

  /**
   * POST /shops/{shopId}/orders
   * Validates stock, snapshots prices, decrements stock and records movements atomically.
   */
  place(input: PlaceOrderInput): Observable<Order> {
    const db = this.db.db();
    const items: OrderItem[] = [];
    for (const line of input.lines) {
      const p = db.products.find(x => x.id === line.productId && x.shopId === input.shopId);
      if (!p || !p.active) return throwError(() => new Error('PRODUCT_UNAVAILABLE'));
      if (line.qty > p.stock) return throwError(() => new Error(`INSUFFICIENT_STOCK:${p.name}`));
      items.push({
        productId: p.id, name: p.name, nameTe: p.nameTe, emoji: p.emoji, unit: p.unit,
        unitPrice: p.sellingPrice, discountPct: p.discountPct, gstPct: p.gstPct, qty: line.qty,
      });
    }
    if (!items.length) return throwError(() => new Error('EMPTY_ORDER'));

    const now = new Date().toISOString();
    let order!: Order;
    this.db.update(d => {
      const seq = (d.orderSeq[input.shopId] ?? 1000) + 1;
      d.orderSeq[input.shopId] = seq;
      order = {
        id: `${input.shopId}-o-${seq}`,
        number: `ORD-${seq}`,
        shopId: input.shopId,
        channel: input.channel,
        customerName: input.customerName.trim(),
        mobile: input.mobile.trim(),
        orderType: input.orderType,
        items,
        extraDiscount: input.extraDiscount ?? 0,
        ...calcTotals(items, input.extraDiscount ?? 0),
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentStatus,
        paymentRef: input.paymentRef,
        cashReceived: input.cashReceived,
        status: input.status ?? 'New',
        createdAt: now,
        updatedAt: now,
      };
      d.orders.unshift(order);
      for (const i of items) {
        const p = d.products.find(x => x.id === i.productId)!;
        p.stock -= i.qty;
        p.soldCount += i.qty;
        d.movements.unshift({
          id: uid('mv-'), shopId: input.shopId, productId: p.id, type: 'SALE', qty: -i.qty,
          balance: p.stock, note: order.number, createdAt: now,
        });
      }
    });
    return this.db.respond(order, 400);
  }

  /** PATCH /orders/{id}/status – cancelling returns items to stock. */
  updateStatus(id: string, status: OrderStatus): Observable<Order> {
    let result!: Order;
    this.db.update(d => {
      const o = d.orders.find(x => x.id === id)!;
      const now = new Date().toISOString();
      if (status === 'Cancelled' && o.status !== 'Cancelled') {
        for (const i of o.items) {
          const p = d.products.find(x => x.id === i.productId);
          if (!p) continue;
          p.stock += i.qty;
          p.soldCount = Math.max(0, p.soldCount - i.qty);
          d.movements.unshift({
            id: uid('mv-'), shopId: o.shopId, productId: p.id, type: 'RETURN', qty: i.qty,
            balance: p.stock, note: `${o.number} cancelled`, createdAt: now,
          });
        }
        if (o.paymentStatus === 'Paid') o.paymentStatus = 'Refunded';
      }
      if (status === 'Completed' && o.paymentMethod === 'Cash') o.paymentStatus = 'Paid';
      o.status = status;
      o.updatedAt = now;
      result = structuredClone(o);
    });
    return this.db.respond(result);
  }

  markPaid(id: string): Observable<Order> {
    let result!: Order;
    this.db.update(d => {
      const o = d.orders.find(x => x.id === id)!;
      o.paymentStatus = 'Paid';
      o.updatedAt = new Date().toISOString();
      result = structuredClone(o);
    });
    return this.db.respond(result);
  }
}
