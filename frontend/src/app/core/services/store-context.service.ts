import { Injectable, computed, inject, signal } from '@angular/core';
import { ShopService } from './shop.service';
import { MockDbService } from './mock-db.service';

/** The shop a customer is browsing (from the QR URL /shop/:shopId). */
@Injectable({ providedIn: 'root' })
export class StoreContextService {
  private readonly shops = inject(ShopService);
  private readonly db = inject(MockDbService);
  readonly shopId = signal('');
  readonly shop = computed(() => { this.db.db(); return this.shops.getShop(this.shopId()); });
  readonly settings = computed(() => { this.db.db(); return this.shops.getSettings(this.shopId()); });
}
