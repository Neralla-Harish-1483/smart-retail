import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { Product } from '../../models';
import { AuthService } from '../../core/services/auth.service';
import { ProductService } from '../../core/services/product.service';
import { CategoryService } from '../../core/services/category.service';
import { ConfirmService, ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { LocalNamePipe, TranslatePipe } from '../../core/i18n/i18n.pipes';
import { finalUnitPrice } from '../../core/utils/pricing';
import { InrPipe } from '../../shared/pipes/format.pipes';
import { SearchBarComponent } from '../../shared/components/search-bar.component';
import { DataTableComponent } from '../../shared/components/data-table.component';
import { PaginationComponent, paginate } from '../../shared/components/pagination.component';
import { EmptyStateComponent } from '../../shared/components/feedback.components';
import { ProductImageComponent } from '../../shared/components/product-image.component';

@Component({
  selector: 'app-owner-product-list',
  imports: [RouterLink, LucideAngularModule, TranslatePipe, LocalNamePipe, InrPipe, SearchBarComponent,
    DataTableComponent, PaginationComponent, EmptyStateComponent, ProductImageComponent],
  templateUrl: './product-list.component.html',
})
export class OwnerProductListComponent {
  private readonly auth = inject(AuthService);
  private readonly products = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly q = signal('');
  readonly category = signal('');
  readonly status = signal<'' | 'active' | 'inactive'>('');
  readonly stock = signal<'' | 'low' | 'out'>('');
  readonly page = signal(1);
  readonly pageSize = 10;
  readonly selected = signal<Set<string>>(new Set());

  readonly categories = computed(() => this.categoryService.list(this.auth.shopId()));
  readonly all = computed(() => this.products.list(this.auth.shopId()));
  readonly filtered = computed(() => {
    const q = this.q().trim().toLowerCase();
    return this.all().filter(p =>
      (!q || p.name.toLowerCase().includes(q) || p.sku.includes(q) || (p.nameTe ?? '').includes(q)) &&
      (!this.category() || p.categoryId === this.category()) &&
      (!this.status() || (this.status() === 'active') === p.active) &&
      (!this.stock() || (this.stock() === 'out' ? p.stock <= 0 : p.stock <= p.minStock)))
      .sort((a, b) => a.name.localeCompare(b.name));
  });
  readonly paged = computed(() => paginate(this.filtered(), this.page(), this.pageSize));
  readonly allOnPageSelected = computed(() => this.paged().length > 0 && this.paged().every(p => this.selected().has(p.id)));

  categoryName(id: string): string { return this.i18n.name(this.categoryService.get(id)); }
  price(p: Product): number { return finalUnitPrice(p.sellingPrice, p.discountPct, p.gstPct); }

  setFilter<T>(sig: { set(v: T): void }, v: T): void { sig.set(v); this.page.set(1); }

  clearSelection(): void { this.selected.set(new Set()); }

  toggle(id: string): void {
    this.selected.update(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }
  togglePage(): void {
    const all = this.allOnPageSelected();
    this.selected.update(s => { const n = new Set(s); this.paged().forEach(p => all ? n.delete(p.id) : n.add(p.id)); return n; });
  }

  toggleActive(p: Product): void {
    this.products.setActive([p.id], !p.active).subscribe(() =>
      this.toast.success(`${this.i18n.name(p)}: ${this.i18n.t(p.active ? 'common.inactive' : 'common.active')}`));
  }

  async remove(p: Product): Promise<void> {
    const ok = await this.confirm.ask({
      title: this.i18n.t('pm.deleteTitle'), message: this.i18n.t('pm.deleteText', { name: this.i18n.name(p) }),
      confirmText: this.i18n.t('common.delete'), danger: true,
    });
    if (!ok) return;
    this.products.delete([p.id]).subscribe(() => {
      this.selected.update(s => { const n = new Set(s); n.delete(p.id); return n; });
      this.toast.success(this.i18n.t('common.deleted'));
    });
  }

  bulkActive(active: boolean): void {
    const ids = [...this.selected()];
    this.products.setActive(ids, active).subscribe(() => {
      this.toast.success(this.i18n.t('common.saved'));
      this.selected.set(new Set());
    });
  }

  async bulkDelete(): Promise<void> {
    const ids = [...this.selected()];
    const ok = await this.confirm.ask({
      title: this.i18n.t('pm.deleteTitle'), message: this.i18n.t('pm.bulkDeleteText', { n: ids.length }),
      confirmText: this.i18n.t('common.delete'), danger: true,
    });
    if (!ok) return;
    this.products.delete(ids).subscribe(() => {
      this.selected.set(new Set());
      this.page.set(1);
      this.toast.success(this.i18n.t('common.deleted'));
    });
  }
}
