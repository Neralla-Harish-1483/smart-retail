import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { StoreContextService } from '../../../core/services/store-context.service';
import { CategoryService } from '../../../core/services/category.service';
import { ProductService } from '../../../core/services/product.service';
import { LocalNamePipe, TranslatePipe } from '../../../core/i18n/i18n.pipes';

@Component({
  selector: 'app-customer-categories',
  imports: [RouterLink, LucideAngularModule, TranslatePipe, LocalNamePipe],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 class="page-title">{{ 'nav.categories' | t }}</h1>
      <p class="page-subtitle">{{ 'store.shopByCategory' | t }}</p>
      <div class="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
        @for (c of categories(); track c.id) {
          <a [routerLink]="['/shop', ctx.shopId(), 'products']" [queryParams]="{ category: c.id }"
             class="group card flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-lift hover:ring-1 hover:ring-primary-200 sm:p-5">
            <span class="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-primary-50 to-primary-100 text-4xl transition group-hover:scale-105">
              @if (c.imageUrl) { <img [src]="c.imageUrl" alt="" class="h-full w-full object-cover" /> } @else { {{ c.emoji }} }
            </span>
            <span class="min-w-0">
              <span class="block font-semibold text-slate-800">{{ c | localName }}</span>
              <span class="text-xs text-slate-500">{{ 'store.productsCount' | t: { n: count(c.id) } }}</span>
            </span>
            <lucide-icon name="chevron-right" [size]="18" class="ml-auto hidden text-slate-300 transition group-hover:text-primary-600 sm:block" />
          </a>
        }
      </div>
    </div>
  `,
})
export class CustomerCategoriesComponent {
  readonly ctx = inject(StoreContextService);
  private readonly categoryService = inject(CategoryService);
  private readonly products = inject(ProductService);
  readonly categories = computed(() => this.categoryService.list(this.ctx.shopId()).filter(c => c.active));
  count(id: string): number {
    return this.products.storefront(this.ctx.shopId()).filter(p => p.categoryId === id).length;
  }
}
