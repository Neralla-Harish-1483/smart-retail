import { Component, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { StoreContextService } from '../../../core/services/store-context.service';
import { ProductService } from '../../../core/services/product.service';
import { CategoryService } from '../../../core/services/category.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocalNamePipe, TranslatePipe } from '../../../core/i18n/i18n.pipes';
import { finalUnitPrice } from '../../../core/utils/pricing';
import { ProductCardComponent } from '../../../shared/components/product-card.component';
import { EmptyStateComponent } from '../../../shared/components/feedback.components';
import { PaginationComponent, paginate } from '../../../shared/components/pagination.component';

type Sort = 'popular' | 'priceAsc' | 'priceDesc' | 'newest';

@Component({
  selector: 'app-product-list',
  imports: [LucideAngularModule, TranslatePipe, LocalNamePipe, ProductCardComponent, EmptyStateComponent, PaginationComponent],
  templateUrl: './product-list.component.html',
})
export class ProductListComponent {
  readonly ctx = inject(StoreContextService);
  private readonly productService = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  readonly q = signal('');
  readonly category = signal('');
  readonly sort = signal<Sort>('popular');
  readonly minPrice = signal<number | null>(null);
  readonly maxPrice = signal<number | null>(null);
  readonly inStockOnly = signal(false);
  readonly view = signal<'grid' | 'list'>((localStorage.getItem('smart-retail.view') as 'grid' | 'list') || 'grid');
  readonly page = signal(1);
  readonly pageSize = 12;
  readonly showFilters = signal(false);

  readonly categories = computed(() => this.categoryService.list(this.ctx.shopId()).filter(c => c.active));
  readonly activeCategory = computed(() => this.categories().find(c => c.id === this.category()));

  readonly filtered = computed(() => {
    const q = this.q().trim().toLowerCase();
    const min = this.minPrice(), max = this.maxPrice();
    const price = (p: { sellingPrice: number; discountPct: number; gstPct: number }) =>
      finalUnitPrice(p.sellingPrice, p.discountPct, p.gstPct);
    const list = this.productService.storefront(this.ctx.shopId()).filter(p =>
      (!q || p.name.toLowerCase().includes(q) || (p.nameTe ?? '').includes(q) || p.sku.includes(q) || (p.subcategory ?? '').toLowerCase().includes(q)) &&
      (!this.category() || p.categoryId === this.category()) &&
      (min == null || price(p) >= min) &&
      (max == null || price(p) <= max) &&
      (!this.inStockOnly() || p.stock > 0));
    const sorted = [...list];
    switch (this.sort()) {
      case 'priceAsc': sorted.sort((a, b) => price(a) - price(b)); break;
      case 'priceDesc': sorted.sort((a, b) => price(b) - price(a)); break;
      case 'newest': sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt)); break;
      default: sorted.sort((a, b) => b.soldCount - a.soldCount);
    }
    // out-of-stock last
    return sorted.sort((a, b) => Number(a.stock <= 0) - Number(b.stock <= 0));
  });
  readonly paged = computed(() => paginate(this.filtered(), this.page(), this.pageSize));
  readonly hasFilters = computed(() => !!(this.q() || this.category() || this.minPrice() != null || this.maxPrice() != null || this.inStockOnly()));

  readonly sorts: { key: Sort; label: string }[] = [
    { key: 'popular', label: 'list.sortPopular' },
    { key: 'priceAsc', label: 'list.sortPriceLow' },
    { key: 'priceDesc', label: 'list.sortPriceHigh' },
    { key: 'newest', label: 'list.sortNewest' },
  ];

  constructor() {
    this.route.queryParamMap.pipe(takeUntilDestroyed()).subscribe(p => {
      this.q.set(p.get('q') ?? '');
      this.category.set(p.get('category') ?? '');
      this.sort.set((p.get('sort') as Sort) || 'popular');
      this.minPrice.set(p.has('min') ? Number(p.get('min')) : null);
      this.maxPrice.set(p.has('max') ? Number(p.get('max')) : null);
      this.inStockOnly.set(p.get('stock') === '1');
      this.page.set(1);
    });
    effect(() => localStorage.setItem('smart-retail.view', this.view()));
  }

  /** Filters live in the URL so they survive refresh and can be shared. */
  setParam(key: string, value: string | number | null): void {
    this.setParams({ [key]: value });
  }

  setParams(params: Record<string, string | number | null>): void {
    const queryParams: Record<string, string | number | null> = {};
    for (const [k, v] of Object.entries(params)) queryParams[k] = v === '' || v == null ? null : v;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  priceInput(key: 'min' | 'max', e: Event): void {
    const v = (e.target as HTMLInputElement).value;
    this.setParam(key, v === '' ? null : Math.max(0, Number(v)));
  }

  clear(): void {
    this.router.navigate([], { relativeTo: this.route, queryParams: {} });
  }

  title(): string {
    return this.activeCategory() ? this.i18n.name(this.activeCategory()) : this.i18n.t('list.title');
  }
}
