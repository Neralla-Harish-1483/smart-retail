import { Injectable, inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { Product, StockMovement, StockMovementType } from '../../models';
import { uid } from '../utils/pricing';
import { MockDbService } from './mock-db.service';

@Injectable({ providedIn: 'root' })
export class InventoryService {
  private readonly db = inject(MockDbService);

  /** GET /shops/{shopId}/stock-movements */
  movements(shopId: string, productId?: string): StockMovement[] {
    return this.db.db().movements.filter(m => m.shopId === shopId && (!productId || m.productId === productId));
  }

  lowStock(shopId: string): Product[] {
    return this.db.db().products
      .filter(p => p.shopId === shopId && p.stock <= p.minStock)
      .sort((a, b) => a.stock - b.stock);
  }

  /**
   * Stock in / out / set.
   * IN and OUT take a positive quantity; ADJUST sets the counted stock.
   */
  move(productId: string, type: Extract<StockMovementType, 'IN' | 'OUT' | 'ADJUST'>, qty: number, note: string): Observable<StockMovement> {
    const p = this.db.db().products.find(x => x.id === productId);
    if (!p) return throwError(() => new Error('NOT_FOUND'));
    const change = type === 'IN' ? qty : type === 'OUT' ? -qty : qty - p.stock;
    if (p.stock + change < 0) return throwError(() => new Error('INSUFFICIENT_STOCK'));

    const mv: StockMovement = {
      id: uid('mv-'), shopId: p.shopId, productId, type, qty: change, balance: p.stock + change,
      note, createdAt: new Date().toISOString(),
    };
    this.db.update(d => {
      d.products.find(x => x.id === productId)!.stock = mv.balance;
      d.movements.unshift(mv);
    });
    return this.db.respond(mv);
  }
}
