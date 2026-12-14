import { Injectable, inject } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { Category } from '../../models';
import { uid } from '../utils/pricing';
import { MockDbService } from './mock-db.service';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  private readonly db = inject(MockDbService);

  /** GET /shops/{shopId}/categories */
  list(shopId: string): Category[] {
    return this.db.db().categories.filter(c => c.shopId === shopId);
  }

  get(id: string): Category | undefined {
    return this.db.db().categories.find(c => c.id === id);
  }

  productCount(categoryId: string): number {
    return this.db.db().products.filter(p => p.categoryId === categoryId).length;
  }

  create(shopId: string, data: Omit<Category, 'id' | 'shopId'>): Observable<Category> {
    const cat: Category = { ...data, id: uid(`${shopId}-cat-`), shopId };
    this.db.update(d => { d.categories.push(cat); });
    return this.db.respond(cat);
  }

  update(id: string, data: Partial<Category>): Observable<Category> {
    let result!: Category;
    this.db.update(d => {
      const c = d.categories.find(x => x.id === id)!;
      Object.assign(c, data, { id: c.id, shopId: c.shopId });
      result = { ...c };
    });
    return this.db.respond(result);
  }

  delete(id: string): Observable<void> {
    if (this.productCount(id) > 0) {
      return throwError(() => new Error('CATEGORY_IN_USE'));
    }
    this.db.update(d => { d.categories = d.categories.filter(c => c.id !== id); });
    return this.db.respond(undefined);
  }
}
