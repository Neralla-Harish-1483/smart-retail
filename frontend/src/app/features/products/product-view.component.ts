import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { ProductService } from '../../core/services/product.service';
import { CategoryService } from '../../core/services/category.service';
import { InventoryService } from '../../core/services/inventory.service';
import { ConfirmService, ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { LocalNamePipe, TranslatePipe } from '../../core/i18n/i18n.pipes';
import { discountedPrice, finalUnitPrice, round2 } from '../../core/utils/pricing';
import { InrPipe, WhenPipe } from '../../shared/pipes/format.pipes';
import { ProductImageComponent } from '../../shared/components/product-image.component';
import { EmptyStateComponent } from '../../shared/components/feedback.components';
import { MovementBadgeComponent } from '../inventory/movement-badge.component';

@Component({
  selector: 'app-product-view',
  imports: [RouterLink, LucideAngularModule, TranslatePipe, LocalNamePipe, InrPipe, WhenPipe, ProductImageComponent,
    EmptyStateComponent, MovementBadgeComponent],
  template: `
    @if (product(); as p) {
      <div class="space-y-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <a routerLink="/owner/products" class="icon-btn bg-white ring-1 ring-slate-200" [attr.aria-label]="'common.back' | t"><lucide-icon name="arrow-left" [size]="18" /></a>
            <div>
              <h1 class="page-title">{{ p | localName }}</h1>
              <p class="page-subtitle font-mono">{{ p.sku }}</p>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <a routerLink="/owner/inventory" [queryParams]="{ adjust: p.id }" class="btn-outline"><lucide-icon name="warehouse" [size]="16" /> {{ 'inv.adjust' | t }}</a>
            <button class="btn-outline text-red-600!" (click)="remove()"><lucide-icon name="trash-2" [size]="16" /> {{ 'common.delete' | t }}</button>
            <a [routerLink]="['/owner/products', p.id, 'edit']" class="btn-primary"><lucide-icon name="pencil" [size]="16" /> {{ 'common.edit' | t }}</a>
          </div>
        </div>

        <div class="grid gap-6 xl:grid-cols-3">
          <div class="card overflow-hidden">
            <app-product-image class="aspect-square w-full" [src]="p.imageUrl" [emoji]="p.emoji" [seed]="p.id" emojiSize="7rem" />
            <div class="flex flex-wrap gap-2 p-5">
              <span class="badge" [class]="p.active ? 'bg-primary-50 text-primary-700' : 'bg-slate-100 text-slate-600'">{{ (p.active ? 'common.active' : 'common.inactive') | t }}</span>
              @if (p.featured) { <span class="badge bg-accent-50 text-accent-700">★ {{ 'store.featured' | t }}</span> }
              <span class="badge bg-slate-100 text-slate-600">{{ category()?.emoji }} {{ category() | localName }}</span>
              @if (p.subcategory) { <span class="badge bg-slate-100 text-slate-600">{{ p.subcategory }}</span> }
            </div>
          </div>

          <div class="space-y-6 xl:col-span-2">
            <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">
              @for (s of stats(); track s.label) {
                <div class="card p-4">
                  <div class="text-xs font-medium text-slate-500">{{ s.label | t }}</div>
                  <div class="mt-1 text-xl font-extrabold" [class]="s.tone">{{ s.value }}</div>
                </div>
              }
            </div>

            <section class="card p-5 sm:p-6">
              <h2 class="mb-4 font-semibold text-slate-900">{{ 'pm.details' | t }}</h2>
              <dl class="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
                <div><dt class="text-slate-500">{{ 'pm.purchasePrice' | t }}</dt><dd class="font-semibold">{{ p.purchasePrice | inr }}</dd></div>
                <div><dt class="text-slate-500">{{ 'pm.sellingPrice' | t }}</dt><dd class="font-semibold">{{ p.sellingPrice | inr }}</dd></div>
                <div><dt class="text-slate-500">{{ 'pm.discount' | t }}</dt><dd class="font-semibold">{{ p.discountPct }}%</dd></div>
                <div><dt class="text-slate-500">{{ 'pm.gst' | t }}</dt><dd class="font-semibold">{{ p.gstPct }}%</dd></div>
                <div><dt class="text-slate-500">{{ 'pm.minStock' | t }}</dt><dd class="font-semibold">{{ p.minStock }} {{ 'unit.' + p.unit | t }}</dd></div>
                <div><dt class="text-slate-500">{{ 'pm.nameTe' | t }}</dt><dd class="font-semibold">{{ p.nameTe || '—' }}</dd></div>
                <div class="sm:col-span-2"><dt class="text-slate-500">{{ 'pm.description' | t }}</dt><dd class="mt-1 text-slate-700">{{ p.description || '—' }}</dd></div>
              </dl>
            </section>

            <section class="card overflow-hidden">
              <h2 class="px-5 pt-5 font-semibold text-slate-900 sm:px-6">{{ 'pm.stockHistory' | t }}</h2>
              @if (movements().length) {
                <div class="table-wrap mt-3">
                  <table class="table">
                    <thead><tr><th>{{ 'common.date' | t }}</th><th>{{ 'inv.type' | t }}</th><th class="text-right">{{ 'inv.change' | t }}</th><th class="text-right">{{ 'inv.balance' | t }}</th><th>{{ 'inv.note' | t }}</th></tr></thead>
                    <tbody>
                      @for (m of movements(); track m.id) {
                        <tr>
                          <td class="whitespace-nowrap text-slate-600">{{ m.createdAt | when }}</td>
                          <td><app-movement-badge [type]="m.type" /></td>
                          <td class="text-right font-semibold" [class]="m.qty < 0 ? 'text-red-600' : 'text-primary-700'">{{ m.qty > 0 ? '+' : '' }}{{ m.qty }}</td>
                          <td class="text-right">{{ m.balance }}</td>
                          <td class="text-slate-500">{{ m.note }}</td>
                        </tr>
                      }
                    </tbody>
                  </table>
                </div>
              } @else {
                <app-empty-state icon="history" [title]="'common.noResults' | t" />
              }
            </section>
          </div>
        </div>
      </div>
    } @else {
      <div class="card">
        <app-empty-state icon="package-x" [title]="'pd.notFound' | t">
          <a routerLink="/owner/products" class="btn-primary">{{ 'common.back' | t }}</a>
        </app-empty-state>
      </div>
    }
  `,
})
export class ProductViewComponent {
  private readonly auth = inject(AuthService);
  private readonly products = inject(ProductService);
  private readonly categories = inject(CategoryService);
  private readonly inventory = inject(InventoryService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);
  private readonly inr = new InrPipe();

  readonly id = input.required<string>();
  readonly product = computed(() => {
    const p = this.products.get(this.id());
    return p && p.shopId === this.auth.shopId() ? p : null;
  });
  readonly category = computed(() => this.product() ? this.categories.get(this.product()!.categoryId) : undefined);
  readonly movements = computed(() => this.inventory.movements(this.auth.shopId(), this.id()).slice(0, 20));
  readonly stats = computed(() => {
    const p = this.product()!;
    const net = discountedPrice(p.sellingPrice, p.discountPct);
    return [
      { label: 'pm.preview', value: this.inr.transform(finalUnitPrice(p.sellingPrice, p.discountPct, p.gstPct)), tone: 'text-slate-900' },
      { label: 'common.stock', value: `${p.stock}`, tone: p.stock <= 0 ? 'text-red-600' : p.stock <= p.minStock ? 'text-accent-600' : 'text-slate-900' },
      { label: 'rep.qtySold', value: `${p.soldCount}`, tone: 'text-slate-900' },
      { label: 'pm.margin', value: this.inr.transform(round2(net - p.purchasePrice)), tone: net < p.purchasePrice ? 'text-red-600' : 'text-primary-700' },
    ];
  });

  async remove(): Promise<void> {
    const p = this.product()!;
    const ok = await this.confirm.ask({
      title: this.i18n.t('pm.deleteTitle'), message: this.i18n.t('pm.deleteText', { name: this.i18n.name(p) }),
      confirmText: this.i18n.t('common.delete'), danger: true,
    });
    if (!ok) return;
    this.products.delete([p.id]).subscribe(() => {
      this.toast.success(this.i18n.t('common.deleted'));
      this.router.navigate(['/owner/products']);
    });
  }
}
