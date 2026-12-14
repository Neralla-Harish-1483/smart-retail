import { Injectable, computed, inject, signal } from '@angular/core';
import { CartLine, OrderItem, Product } from '../../models';
import { calcTotals } from '../utils/pricing';
import { MockDbService } from './mock-db.service';
import { StoreContextService } from './store-context.service';

const KEY = 'smart-retail.cart';

export interface CartRow { product: Product; qty: number; }

/** Customer cart, kept per shop so carts never mix between stores. */
@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly db = inject(MockDbService);
  private readonly carts = signal<Record<string, CartLine[]>>(this.restore());
  readonly shopId = inject(StoreContextService).shopId;

  readonly lines = computed(() => this.carts()[this.shopId()] ?? []);

  readonly rows = computed<CartRow[]>(() => {
    const products = this.db.db().products;
    return this.lines()
      .map(l => ({ product: products.find(p => p.id === l.productId)!, qty: l.qty }))
      .filter(r => !!r.product);
  });

  readonly count = computed(() => this.lines().reduce((s, l) => s + l.qty, 0));

  readonly totals = computed(() => calcTotals(this.rows().map(r => toItem(r.product, r.qty))));

  /** Lines whose quantity now exceeds available stock (stock may change after adding). */
  readonly stockIssues = computed(() =>
    this.rows().filter(r => !r.product.active || r.qty > r.product.stock));

  qtyOf(productId: string): number {
    return this.lines().find(l => l.productId === productId)?.qty ?? 0;
  }

  /** Returns the quantity actually in the cart after the change (capped at stock). */
  add(product: Product, qty = 1): number {
    const current = this.qtyOf(product.id);
    return this.setQty(product, current + qty);
  }

  setQty(product: Product, qty: number): number {
    const capped = Math.max(0, Math.min(qty, product.stock));
    this.write(lines => {
      const rest = lines.filter(l => l.productId !== product.id);
      if (capped <= 0) return rest;
      const existing = lines.findIndex(l => l.productId === product.id);
      const line = { productId: product.id, qty: capped };
      if (existing === -1) return [...rest, line];
      const copy = [...lines];
      copy[existing] = line;
      return copy;
    });
    return capped;
  }

  remove(productId: string): void {
    this.write(lines => lines.filter(l => l.productId !== productId));
  }

  clear(): void {
    this.write(() => []);
  }

  private write(fn: (lines: CartLine[]) => CartLine[]): void {
    const shop = this.shopId();
    this.carts.update(all => ({ ...all, [shop]: fn(all[shop] ?? []) }));
    localStorage.setItem(KEY, JSON.stringify(this.carts()));
  }

  private restore(): Record<string, CartLine[]> {
    try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; }
  }
}

export const toItem = (p: Product, qty: number): OrderItem => ({
  productId: p.id, name: p.name, nameTe: p.nameTe, emoji: p.emoji, unit: p.unit,
  unitPrice: p.sellingPrice, discountPct: p.discountPct, gstPct: p.gstPct, qty,
});
