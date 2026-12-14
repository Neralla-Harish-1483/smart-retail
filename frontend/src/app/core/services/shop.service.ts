import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Shop, ShopSettings } from '../../models';
import { MockDbService } from './mock-db.service';

@Injectable({ providedIn: 'root' })
export class ShopService {
  private readonly db = inject(MockDbService);

  getShop(shopId: string): Shop | undefined {
    return this.db.db().shops.find(s => s.id === shopId);
  }

  getSettings(shopId: string): ShopSettings | undefined {
    return this.db.db().settings.find(s => s.shopId === shopId);
  }

  /** PUT /shops/{shopId}/settings */
  updateSettings(shopId: string, patch: Partial<ShopSettings>): Observable<ShopSettings> {
    let result!: ShopSettings;
    this.db.update(d => {
      const s = d.settings.find(x => x.shopId === shopId)!;
      Object.assign(s, patch, { shopId });
      const shop = d.shops.find(x => x.id === shopId)!;
      shop.name = s.name;
      shop.nameTe = s.nameTe;
      shop.logoUrl = s.logoUrl;
      result = { ...s };
    });
    return this.db.respond(result);
  }
}
