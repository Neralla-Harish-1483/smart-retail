import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { Product } from '../../models';
import { CartService } from '../../core/services/cart.service';
import { ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { LocalNamePipe, TranslatePipe } from '../../core/i18n/i18n.pipes';
import { finalUnitPrice } from '../../core/utils/pricing';
import { InrPipe } from '../pipes/format.pipes';
import { ProductImageComponent } from './product-image.component';
import { QtyStepperComponent } from './qty-stepper.component';

@Component({
  selector: 'app-product-card',
  imports: [RouterLink, LucideAngularModule, TranslatePipe, LocalNamePipe, InrPipe, ProductImageComponent, QtyStepperComponent],
  template: `
    <article class="group card flex h-full overflow-hidden transition duration-200 hover:-translate-y-0.5 hover:shadow-lift"
             [class]="layout() === 'list' ? 'flex-row' : 'flex-col'">
      <a [routerLink]="link()" class="relative block shrink-0 overflow-hidden"
         [class]="layout() === 'list' ? 'w-28 sm:w-40' : 'aspect-[4/3]'" [attr.aria-label]="product() | localName">
        <app-product-image class="h-full w-full transition duration-300 group-hover:scale-105"
                           [src]="product().imageUrl" [emoji]="product().emoji" [seed]="product().id"
                           [alt]="product() | localName" [emojiSize]="layout() === 'list' ? '2.5rem' : '3.5rem'" />
        @if (product().discountPct > 0) {
          <span class="badge absolute left-2.5 top-2.5 bg-accent-500 text-white shadow-sm">{{ 'common.off' | t: { n: product().discountPct } }}</span>
        }
        @if (out()) {
          <div class="absolute inset-0 flex items-center justify-center bg-white/70 backdrop-blur-[1px]">
            <span class="badge bg-slate-800 text-white">{{ 'common.outOfStock' | t }}</span>
          </div>
        }
      </a>

      <div class="flex flex-1 flex-col p-3.5 sm:p-4">
        <a [routerLink]="link()" class="line-clamp-2 text-sm font-semibold leading-snug text-slate-800 hover:text-primary-700 sm:text-[15px]">
          {{ product() | localName }}
        </a>
        @if (layout() === 'list') {
          <p class="mt-1 line-clamp-2 text-xs text-slate-500">{{ product().description }}</p>
        }
        <div class="mt-2 flex items-baseline gap-2">
          <span class="text-lg font-bold text-slate-900">{{ price() | inr }}</span>
          @if (product().discountPct > 0) {
            <span class="text-xs text-slate-400 line-through">{{ mrp() | inr }}</span>
          }
          <span class="text-[11px] text-slate-400">/ {{ 'unit.' + product().unit | t }}</span>
        </div>
        <div class="mt-1 text-xs font-medium">
          @if (out()) {
            <span class="text-red-600">{{ 'common.outOfStock' | t }}</span>
          } @else if (product().stock <= product().minStock) {
            <span class="text-accent-600">{{ 'common.lowStock' | t: { n: product().stock } }}</span>
          } @else {
            <span class="text-primary-600">● {{ 'common.inStock' | t }}</span>
          }
        </div>

        <div class="mt-auto flex items-center gap-2 pt-3">
          @if (!out()) {
            <app-qty-stepper size="sm" [value]="qty()" [max]="available()" (change)="qty.set($event)" />
            <button class="btn-primary btn-sm flex-1 py-2!" (click)="add()" [disabled]="available() < 1">
              <lucide-icon name="shopping-cart" [size]="14" />
              <span class="hidden sm:inline">{{ 'common.add' | t }}</span>
              @if (inCart()) { <span class="rounded-full bg-white/25 px-1.5 text-[10px]">{{ inCart() }}</span> }
            </button>
          } @else {
            <button class="btn-outline btn-sm w-full" disabled>{{ 'common.outOfStock' | t }}</button>
          }
        </div>
      </div>
    </article>
  `,
  host: { class: 'block' },
})
export class ProductCardComponent {
  private readonly cart = inject(CartService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly product = input.required<Product>();
  readonly shopId = input.required<string>();
  readonly layout = input<'grid' | 'list'>('grid');

  readonly qty = signal(1);
  readonly link = computed(() => ['/shop', this.shopId(), 'product', this.product().id]);
  readonly price = computed(() => finalUnitPrice(this.product().sellingPrice, this.product().discountPct, this.product().gstPct));
  readonly mrp = computed(() => finalUnitPrice(this.product().sellingPrice, 0, this.product().gstPct));
  readonly out = computed(() => this.product().stock <= 0);
  readonly inCart = computed(() => this.cart.qtyOf(this.product().id));
  /** What can still be added given what's already in the cart. */
  readonly available = computed(() => Math.max(0, this.product().stock - this.inCart()));

  add(): void {
    const p = this.product();
    const want = Math.min(this.qty(), this.available());
    if (want < 1) {
      this.toast.warning(this.i18n.t('store.maxStock', { n: p.stock }));
      return;
    }
    this.cart.add(p, want);
    this.qty.set(1);
    this.toast.success(this.i18n.t('store.added', { name: this.i18n.name(p) }));
  }
}
