import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { StoreContextService } from '../../../core/services/store-context.service';
import { ProductService } from '../../../core/services/product.service';
import { CategoryService } from '../../../core/services/category.service';
import { LocalNamePipe, TranslatePipe } from '../../../core/i18n/i18n.pipes';
import { ProductCardComponent } from '../../../shared/components/product-card.component';

@Component({
  selector: 'app-home',
  imports: [RouterLink, LucideAngularModule, TranslatePipe, LocalNamePipe, ProductCardComponent],
  templateUrl: './home.component.html',
})
export class HomeComponent {
  readonly ctx = inject(StoreContextService);
  private readonly products = inject(ProductService);
  private readonly categoryService = inject(CategoryService);

  readonly all = computed(() => this.products.storefront(this.ctx.shopId()));
  readonly categories = computed(() => this.categoryService.list(this.ctx.shopId()).filter(c => c.active));
  readonly featured = computed(() => this.all().filter(p => p.featured).slice(0, 8));
  readonly bestSellers = computed(() => [...this.all()].sort((a, b) => b.soldCount - a.soldCount).slice(0, 8));
  readonly recent = computed(() => [...this.all()].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 8));
  readonly iceCreamCat = computed(() => this.categories().find(c => c.name === 'Ice Cream')?.id);
  readonly groceryCat = computed(() => this.categories().find(c => c.name === 'Grocery')?.id);

  countIn(categoryId: string): number {
    return this.all().filter(p => p.categoryId === categoryId).length;
  }
}
