import { Component, computed, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { StoreContextService } from '../../../core/services/store-context.service';
import { ProductService } from '../../../core/services/product.service';
import { CategoryService } from '../../../core/services/category.service';
import { CartService } from '../../../core/services/cart.service';
import { ToastService } from '../../../core/services/ui.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocalNamePipe, TranslatePipe } from '../../../core/i18n/i18n.pipes';
import { finalUnitPrice, round2 } from '../../../core/utils/pricing';
import { InrPipe } from '../../../shared/pipes/format.pipes';
import { ProductImageComponent } from '../../../shared/components/product-image.component';
import { QtyStepperComponent } from '../../../shared/components/qty-stepper.component';
import { ProductCardComponent } from '../../../shared/components/product-card.component';
import { EmptyStateComponent } from '../../../shared/components/feedback.components';

@Component({
  selector: 'app-product-detail',
  imports: [RouterLink, LucideAngularModule, TranslatePipe, LocalNamePipe, InrPipe, ProductImageComponent,
    QtyStepperComponent, ProductCardComponent, EmptyStateComponent],
  template: `
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      @if (product(); as p) {
        <nav class="mb-5 flex items-center gap-1.5 text-sm text-slate-500">
          <a [routerLink]="['/shop', ctx.shopId()]" class="hover:text-primary-700">{{ 'nav.home' | t }}</a>
          <lucide-icon name="chevron-right" [size]="14" />
          <a [routerLink]="['/shop', ctx.shopId(), 'products']" [queryParams]="{ category: p.categoryId }" class="hover:text-primary-700">{{ category() | localName }}</a>
          <lucide-icon name="chevron-right" [size]="14" />
          <span class="truncate text-slate-700">{{ p | localName }}</span>
        </nav>

        <div class="grid gap-6 lg:grid-cols-2 lg:gap-10">
          <div class="card relative overflow-hidden">
            <app-product-image class="aspect-square w-full" [src]="p.imageUrl" [emoji]="p.emoji" [seed]="p.id" [alt]="p | localName" emojiSize="9rem" />
            @if (p.discountPct > 0) {
              <span class="badge absolute left-4 top-4 bg-accent-500 px-3 py-1 text-sm text-white shadow">{{ 'common.off' | t: { n: p.discountPct } }}</span>
            }
          </div>

          <div class="flex flex-col animate-slide-up">
            <span class="badge w-fit bg-primary-50 text-primary-700">{{ category()?.emoji }} {{ category() | localName }}</span>
            <h1 class="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{{ p | localName }}</h1>
            @if (p.subcategory) { <p class="mt-1 text-sm text-slate-500">{{ p.subcategory }}</p> }

            <div class="mt-5 flex flex-wrap items-baseline gap-3">
              <span class="text-3xl font-extrabold text-slate-900">{{ price() | inr }}</span>
              @if (p.discountPct > 0) {
                <span class="text-lg text-slate-400 line-through">{{ mrp() | inr }}</span>
                <span class="badge bg-accent-50 text-accent-700">{{ 'pd.youSave' | t: { n: saving() } }}</span>
              }
            </div>
            <p class="mt-1 text-xs text-slate-500">{{ 'common.per' | t: { u: ('unit.' + p.unit | t) } }} · {{ 'pd.inclGst' | t: { n: p.gstPct } }}</p>

            <div class="mt-4">
              @if (p.stock <= 0) {
                <span class="badge bg-red-50 text-red-700 ring-1 ring-red-200">{{ 'common.outOfStock' | t }}</span>
              } @else if (p.stock <= p.minStock) {
                <span class="badge bg-accent-50 text-accent-700 ring-1 ring-accent-200">{{ 'common.lowStock' | t: { n: p.stock } }}</span>
              } @else {
                <span class="badge bg-primary-50 text-primary-700 ring-1 ring-primary-200">{{ 'common.inStock' | t }}</span>
              }
            </div>

            <div class="mt-6 rounded-2xl bg-white p-5 ring-1 ring-slate-200/70">
              <h2 class="text-sm font-semibold text-slate-900">{{ 'pd.description' | t }}</h2>
              <p class="mt-2 text-sm leading-relaxed text-slate-600">{{ p.description }}</p>
            </div>

            @if (p.stock > 0) {
              <div class="mt-6 flex flex-wrap items-center gap-3">
                <app-qty-stepper [value]="qty()" [max]="Math.max(1, available())" (change)="qty.set($event)" />
                <button class="btn-outline flex-1 sm:flex-none" (click)="add()" [disabled]="available() < 1">
                  <lucide-icon name="shopping-cart" [size]="18" /> {{ 'store.addToCart' | t }}
                </button>
                <button class="btn-accent flex-1 sm:flex-none" (click)="buyNow()">
                  <lucide-icon name="zap" [size]="18" /> {{ 'pd.buyNow' | t }}
                </button>
              </div>
              @if (inCart()) {
                <p class="mt-3 text-sm text-primary-700">
                  <lucide-icon name="circle-check" [size]="14" class="mr-1 align-[-2px]" />{{ 'store.inCart' | t }}: {{ inCart() }} ·
                  <a [routerLink]="['/shop', ctx.shopId(), 'cart']" class="font-semibold underline">{{ 'nav.cart' | t }}</a>
                </p>
              }
            }
          </div>
        </div>

        @if (related().length) {
          <section class="mt-12">
            <h2 class="mb-4 text-xl font-bold text-slate-900">{{ 'pd.related' | t }}</h2>
            <div class="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
              @for (r of related(); track r.id) { <app-product-card [product]="r" [shopId]="ctx.shopId()" /> }
            </div>
          </section>
        }
      } @else {
        <div class="card">
          <app-empty-state icon="package-x" [title]="'pd.notFound' | t">
            <a [routerLink]="['/shop', ctx.shopId(), 'products']" class="btn-primary">{{ 'cart.continue' | t }}</a>
          </app-empty-state>
        </div>
      }
    </div>
  `,
})
export class ProductDetailComponent {
  protected readonly Math = Math;
  readonly ctx = inject(StoreContextService);
  private readonly products = inject(ProductService);
  private readonly categories = inject(CategoryService);
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  /** Bound from the :productId route param (withComponentInputBinding). */
  readonly productId = input.required<string>();
  readonly qty = signal(1);

  readonly product = computed(() => {
    const p = this.products.storefront(this.ctx.shopId()).find(x => x.id === this.productId());
    return p ?? null;
  });
  readonly category = computed(() => this.product() ? this.categories.get(this.product()!.categoryId) : undefined);
  readonly price = computed(() => { const p = this.product()!; return finalUnitPrice(p.sellingPrice, p.discountPct, p.gstPct); });
  readonly mrp = computed(() => { const p = this.product()!; return finalUnitPrice(p.sellingPrice, 0, p.gstPct); });
  readonly saving = computed(() => round2(this.mrp() - this.price()));
  readonly inCart = computed(() => this.product() ? this.cart.qtyOf(this.product()!.id) : 0);
  readonly available = computed(() => Math.max(0, (this.product()?.stock ?? 0) - this.inCart()));
  readonly related = computed(() => {
    const p = this.product();
    if (!p) return [];
    return this.products.storefront(this.ctx.shopId())
      .filter(x => x.categoryId === p.categoryId && x.id !== p.id && x.stock > 0).slice(0, 4);
  });

  add(): boolean {
    const p = this.product()!;
    const want = Math.min(this.qty(), this.available());
    if (want < 1) {
      this.toast.warning(this.i18n.t('store.maxStock', { n: p.stock }));
      return false;
    }
    this.cart.add(p, want);
    this.qty.set(1);
    this.toast.success(this.i18n.t('store.added', { name: this.i18n.name(p) }));
    return true;
  }

  buyNow(): void {
    if (this.available() >= 1) this.add();
    if (this.inCart()) this.router.navigate(['/shop', this.ctx.shopId(), 'checkout']);
  }
}
