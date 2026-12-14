import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { Product, StockMovementType } from '../../models';
import { AuthService } from '../../core/services/auth.service';
import { InventoryService } from '../../core/services/inventory.service';
import { ProductService } from '../../core/services/product.service';
import { CategoryService } from '../../core/services/category.service';
import { ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { LocalNamePipe, TranslatePipe } from '../../core/i18n/i18n.pipes';
import { round2 } from '../../core/utils/pricing';
import { InrPipe, WhenPipe } from '../../shared/pipes/format.pipes';
import { DataTableComponent } from '../../shared/components/data-table.component';
import { PaginationComponent, paginate } from '../../shared/components/pagination.component';
import { SearchBarComponent } from '../../shared/components/search-bar.component';
import { ModalComponent } from '../../shared/components/modal.component';
import { FieldErrorComponent } from '../../shared/components/field-error.component';
import { EmptyStateComponent } from '../../shared/components/feedback.components';
import { MovementBadgeComponent } from './movement-badge.component';

type MoveType = Extract<StockMovementType, 'IN' | 'OUT' | 'ADJUST'>;

@Component({
  selector: 'app-inventory',
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule, TranslatePipe, LocalNamePipe, InrPipe, WhenPipe,
    DataTableComponent, PaginationComponent, SearchBarComponent, ModalComponent, FieldErrorComponent,
    EmptyStateComponent, MovementBadgeComponent],
  templateUrl: './inventory.component.html',
})
export class InventoryComponent {
  private readonly auth = inject(AuthService);
  private readonly inventory = inject(InventoryService);
  private readonly products = inject(ProductService);
  private readonly categories = inject(CategoryService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  protected readonly Math = Math;
  readonly tab = signal<'stock' | 'history'>('stock');
  readonly q = signal('');
  readonly stockFilter = signal<'' | 'low' | 'out'>('');
  readonly typeFilter = signal<'' | StockMovementType>('');
  readonly page = signal(1);
  readonly histPage = signal(1);
  readonly pageSize = 12;
  readonly moveTypes: StockMovementType[] = ['IN', 'OUT', 'ADJUST', 'SALE', 'RETURN'];

  readonly all = computed(() => this.products.list(this.auth.shopId()));
  readonly summary = computed(() => {
    const all = this.all();
    return {
      skus: all.length,
      value: round2(all.reduce((s, p) => s + p.purchasePrice * Math.max(0, p.stock), 0)),
      low: all.filter(p => p.stock > 0 && p.stock <= p.minStock).length,
      out: all.filter(p => p.stock <= 0).length,
    };
  });
  readonly rows = computed(() => {
    const q = this.q().trim().toLowerCase();
    return this.all().filter(p =>
      (!q || p.name.toLowerCase().includes(q) || p.sku.includes(q)) &&
      (!this.stockFilter() || (this.stockFilter() === 'out' ? p.stock <= 0 : p.stock <= p.minStock)))
      .sort((a, b) => (a.stock / Math.max(1, a.minStock)) - (b.stock / Math.max(1, b.minStock)));
  });
  readonly pagedRows = computed(() => paginate(this.rows(), this.page(), this.pageSize));

  readonly history = computed(() => {
    const q = this.q().trim().toLowerCase();
    const names = new Map(this.all().map(p => [p.id, p]));
    return this.inventory.movements(this.auth.shopId())
      .filter(m => !this.typeFilter() || m.type === this.typeFilter())
      .map(m => ({ ...m, product: names.get(m.productId) }))
      .filter(m => !q || (m.product?.name.toLowerCase().includes(q) ?? false) || m.note.toLowerCase().includes(q))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  });
  readonly pagedHistory = computed(() => paginate(this.history(), this.histPage(), this.pageSize));

  // ---- Stock movement dialog ----
  readonly target = signal<Product | null>(null);
  readonly saving = signal(false);
  readonly moveForm = inject(FormBuilder).nonNullable.group({
    type: ['IN' as MoveType],
    qty: [1, [Validators.required, Validators.min(0)]],
    note: [''],
  });
  private readonly moveValues = toSignal(this.moveForm.valueChanges, { initialValue: this.moveForm.getRawValue() });
  readonly newBalance = computed(() => {
    const p = this.target();
    if (!p) return 0;
    const v = this.moveValues();
    const qty = Math.round(Number(v.qty) || 0);
    return v.type === 'IN' ? p.stock + qty : v.type === 'OUT' ? p.stock - qty : qty;
  });

  constructor() {
    const params = inject(ActivatedRoute).snapshot.queryParamMap;
    if (params.get('filter') === 'low') this.stockFilter.set('low');
    const adjust = params.get('adjust');
    if (adjust) {
      const p = this.products.get(adjust);
      if (p && p.shopId === this.auth.shopId()) queueMicrotask(() => this.openMove(p, 'IN'));
    }
  }

  categoryName(id: string): string { return this.i18n.name(this.categories.get(id)); }

  setFilter<T>(sig: { set(v: T): void }, v: T): void { sig.set(v); this.page.set(1); this.histPage.set(1); }

  openMove(p: Product, type: MoveType): void {
    this.target.set(p);
    this.moveForm.reset({ type, qty: type === 'ADJUST' ? p.stock : 1, note: '' });
  }

  setType(type: MoveType): void {
    const p = this.target();
    this.moveForm.patchValue({ type, qty: type === 'ADJUST' ? (p?.stock ?? 0) : 1 });
  }

  saveMove(): void {
    const p = this.target();
    if (!p || this.moveForm.invalid) { this.moveForm.markAllAsTouched(); return; }
    const v = this.moveForm.getRawValue();
    const qty = Math.round(Number(v.qty));
    if (v.type !== 'ADJUST' && qty <= 0) { this.moveForm.controls.qty.setErrors({ min: { min: 1 } }); this.moveForm.markAllAsTouched(); return; }
    if (this.newBalance() < 0) { this.toast.error(this.i18n.t('inv.insufficient')); return; }
    this.saving.set(true);
    const note = v.note.trim() || this.i18n.t('mv.' + v.type);
    this.inventory.move(p.id, v.type, qty, note).subscribe({
      next: () => { this.saving.set(false); this.target.set(null); this.toast.success(this.i18n.t('inv.updated')); },
      error: () => { this.saving.set(false); this.toast.error(this.i18n.t('inv.insufficient')); },
    });
  }
}
