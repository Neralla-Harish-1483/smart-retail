import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { StoreContextService } from '../../../core/services/store-context.service';
import { CartService } from '../../../core/services/cart.service';
import { ConfirmService, ToastService } from '../../../core/services/ui.service';
import { I18nService } from '../../../core/i18n/i18n.service';
import { LocalNamePipe, TranslatePipe } from '../../../core/i18n/i18n.pipes';
import { finalUnitPrice } from '../../../core/utils/pricing';
import { InrPipe } from '../../../shared/pipes/format.pipes';
import { ProductImageComponent } from '../../../shared/components/product-image.component';
import { QtyStepperComponent } from '../../../shared/components/qty-stepper.component';
import { EmptyStateComponent } from '../../../shared/components/feedback.components';
import { OrderSummaryComponent } from '../../../shared/components/order-summary.component';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, LucideAngularModule, TranslatePipe, LocalNamePipe, InrPipe, ProductImageComponent,
    QtyStepperComponent, EmptyStateComponent, OrderSummaryComponent],
  template: `
    <div class="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div class="mb-6 flex items-center justify-between">
        <h1 class="page-title">{{ 'cart.title' | t }}
          @if (cart.count()) { <span class="text-base font-medium text-slate-400">({{ cart.count() }})</span> }
        </h1>
        @if (cart.count()) {
          <button class="btn-ghost btn-sm text-red-600!" (click)="clear()"><lucide-icon name="trash-2" [size]="14" /> {{ 'cart.clear' | t }}</button>
        }
      </div>

      @if (cart.rows().length) {
        @if (cart.stockIssues().length) {
          <div class="mb-4 flex items-start gap-3 rounded-xl border border-accent-200 bg-accent-50 p-4 text-sm text-accent-800">
            <lucide-icon name="triangle-alert" [size]="18" class="mt-0.5 shrink-0" /> {{ 'cart.stockChanged' | t }}
          </div>
        }
        <div class="grid gap-6 lg:grid-cols-[1fr_360px]">
          <div class="card divide-y divide-slate-100">
            @for (r of cart.rows(); track r.product.id) {
              <div class="flex gap-4 p-4 animate-fade-in">
                <a [routerLink]="['/shop', ctx.shopId(), 'product', r.product.id]" class="shrink-0">
                  <app-product-image class="h-20 w-20 rounded-xl sm:h-24 sm:w-24" [src]="r.product.imageUrl" [emoji]="r.product.emoji" [seed]="r.product.id" emojiSize="2.5rem" />
                </a>
                <div class="flex min-w-0 flex-1 flex-col">
                  <div class="flex items-start justify-between gap-2">
                    <a [routerLink]="['/shop', ctx.shopId(), 'product', r.product.id]" class="line-clamp-2 font-semibold text-slate-800 hover:text-primary-700">{{ r.product | localName }}</a>
                    <button class="icon-btn h-8! w-8! shrink-0 text-slate-400 hover:text-red-600!" (click)="remove(r.product.id)" [attr.aria-label]="'cart.remove' | t">
                      <lucide-icon name="x" [size]="16" />
                    </button>
                  </div>
                  <div class="mt-0.5 text-sm text-slate-500">
                    {{ unit(r.product) | inr }} / {{ 'unit.' + r.product.unit | t }}
                    @if (r.product.discountPct) { <span class="ml-1 font-medium text-accent-600">{{ 'common.off' | t: { n: r.product.discountPct } }}</span> }
                  </div>
                  @if (r.qty > r.product.stock || !r.product.active) {
                    <p class="mt-1 text-xs font-medium text-red-600">
                      {{ r.product.stock > 0 && r.product.active ? ('store.maxStock' | t: { n: r.product.stock }) : ('common.outOfStock' | t) }}
                    </p>
                  }
                  <div class="mt-auto flex items-center justify-between pt-2">
                    <app-qty-stepper size="sm" [value]="r.qty" [max]="Math.max(r.product.stock, 1)" (change)="cart.setQty(r.product, $event)" />
                    <span class="font-bold text-slate-900">{{ unit(r.product) * r.qty | inr }}</span>
                  </div>
                </div>
              </div>
            }
          </div>

          <div class="space-y-3 lg:sticky lg:top-24 lg:h-fit">
            <app-order-summary [totals]="cart.totals()" />
            <a [routerLink]="['/shop', ctx.shopId(), 'checkout']" class="btn-accent w-full py-3! text-base"
               [class.pointer-events-none]="cart.stockIssues().length" [class.opacity-50]="cart.stockIssues().length">
              {{ 'cart.checkout' | t }} <lucide-icon name="arrow-right" [size]="18" />
            </a>
            <a [routerLink]="['/shop', ctx.shopId(), 'products']" class="btn-ghost w-full">
              <lucide-icon name="arrow-left" [size]="16" /> {{ 'cart.continue' | t }}
            </a>
          </div>
        </div>
      } @else {
        <div class="card">
          <app-empty-state icon="shopping-cart" [title]="'cart.empty' | t" [text]="'cart.emptyText' | t">
            <a [routerLink]="['/shop', ctx.shopId(), 'products']" class="btn-primary">{{ 'cart.continue' | t }}</a>
          </app-empty-state>
        </div>
      }
    </div>
  `,
})
export class CartComponent {
  protected readonly Math = Math;
  readonly ctx = inject(StoreContextService);
  readonly cart = inject(CartService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  unit(p: { sellingPrice: number; discountPct: number; gstPct: number }): number {
    return finalUnitPrice(p.sellingPrice, p.discountPct, p.gstPct);
  }

  remove(id: string): void {
    this.cart.remove(id);
    this.toast.info(this.i18n.t('cart.removed'));
  }

  async clear(): Promise<void> {
    if (await this.confirm.ask({ title: this.i18n.t('cart.clear'), message: this.i18n.t('cart.clearConfirm'), danger: true, confirmText: this.i18n.t('cart.clear') })) {
      this.cart.clear();
    }
  }
}
