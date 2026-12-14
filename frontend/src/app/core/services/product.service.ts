import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Product } from '../../models';
import { uid } from '../utils/pricing';
import { MockDbService } from './mock-db.service';

export type ProductInput = Omit<Product, 'id' | 'shopId' | 'soldCount' | 'createdAt'>;

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly db = inject(MockDbService);

  /** GET /shops/{shopId}/products */
  list(shopId: string): Product[] {
    return this.db.db().products.filter(p => p.shopId === shopId);
  }

  /** Products a customer can see: active, in an active category. */
  storefront(shopId: string): Product[] {
    const activeCats = new Set(this.db.db().categories.filter(c => c.shopId === shopId && c.active).map(c => c.id));
    return this.list(shopId).filter(p => p.active && activeCats.has(p.categoryId));
  }

  get(id: string): Product | undefined {
    return this.db.db().products.find(p => p.id === id);
  }

  findBySku(shopId: string, sku: string): Product | undefined {
    return this.list(shopId).find(p => p.sku === sku.trim());
  }

  skuExists(shopId: string, sku: string, exceptId?: string): boolean {
    return this.list(shopId).some(p => p.sku === sku.trim() && p.id !== exceptId);
  }

  create(shopId: string, data: ProductInput): Observable<Product> {
    const product: Product = {
      ...data, id: uid(`${shopId}-p-`), shopId, soldCount: 0, createdAt: new Date().toISOString(),
    };
    this.db.update(d => {
      d.products.push(product);
      if (product.stock > 0) {
        d.movements.unshift({
          id: uid('mv-'), shopId, productId: product.id, type: 'IN', qty: product.stock,
          balance: product.stock, note: 'Opening stock', createdAt: product.createdAt,
        });
      }
    });
    return this.db.respond(product);
  }

  update(id: string, data: Partial<ProductInput>): Observable<Product> {
    let result!: Product;
    this.db.update(d => {
      const p = d.products.find(x => x.id === id)!;
      const before = p.stock;
      Object.assign(p, data);
      if (data.stock !== undefined && data.stock !== before) {
        d.movements.unshift({
          id: uid('mv-'), shopId: p.shopId, productId: p.id, type: 'ADJUST', qty: p.stock - before,
          balance: p.stock, note: 'Edited in product form', createdAt: new Date().toISOString(),
        });
      }
      result = { ...p };
    });
    return this.db.respond(result);
  }

  delete(ids: string[]): Observable<void> {
    const set = new Set(ids);
    this.db.update(d => { d.products = d.products.filter(p => !set.has(p.id)); });
    return this.db.respond(undefined);
  }

  setActive(ids: string[], active: boolean): Observable<void> {
    const set = new Set(ids);
    this.db.update(d => d.products.forEach(p => { if (set.has(p.id)) p.active = active; }));
    return this.db.respond(undefined);
  }
}
