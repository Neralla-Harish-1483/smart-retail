import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { UNITS, Unit } from '../../models';
import { AuthService } from '../../core/services/auth.service';
import { ProductInput, ProductService } from '../../core/services/product.service';
import { CategoryService } from '../../core/services/category.service';
import { ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { LocalNamePipe, TranslatePipe } from '../../core/i18n/i18n.pipes';
import { finalUnitPrice, round2 } from '../../core/utils/pricing';
import { InrPipe } from '../../shared/pipes/format.pipes';
import { FieldErrorComponent } from '../../shared/components/field-error.component';
import { ImagePickerComponent } from '../../shared/components/image-picker.component';
import { EmptyStateComponent } from '../../shared/components/feedback.components';

export const EMOJIS = ['🍦', '🍨', '🍧', '🍫', '🥛', '🧀', '🧈', '🍚', '🌾', '🫘', '🥜', '🍪', '🥤', '🧃', '☕', '🍵', '🍟', '🥟', '🧴', '🧼', '🧺', '🍓', '🥭', '🍌', '🍎', '🥚', '🍞', '📦'];
export const GST_RATES = [0, 5, 12, 18, 28];

@Component({
  selector: 'app-product-form',
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule, TranslatePipe, LocalNamePipe, InrPipe,
    FieldErrorComponent, ImagePickerComponent, EmptyStateComponent],
  templateUrl: './product-form.component.html',
})
export class ProductFormComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly products = inject(ProductService);
  private readonly categoryService = inject(CategoryService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  /** Route param – present when editing. */
  readonly id = input<string>();
  readonly units = UNITS;
  readonly gstRates = GST_RATES;
  readonly emojis = EMOJIS;
  readonly saving = signal(false);
  readonly notFound = signal(false);
  readonly imageUrl = signal<string | undefined>(undefined);
  readonly categories = computed(() => this.categoryService.list(this.auth.shopId()));

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    nameTe: [''],
    sku: ['', [Validators.required, (c: AbstractControl) => this.skuValidator(c)]],
    categoryId: ['', Validators.required],
    subcategory: [''],
    description: [''],
    purchasePrice: [0, [Validators.required, Validators.min(0)]],
    sellingPrice: [0, [Validators.required, Validators.min(0.01)]],
    discountPct: [0, [Validators.min(0), Validators.max(100)]],
    gstPct: [5, Validators.required],
    stock: [0, [Validators.required, Validators.min(0)]],
    minStock: [5, [Validators.required, Validators.min(0)]],
    unit: ['piece' as Unit, Validators.required],
    active: [true],
    featured: [false],
    emoji: ['📦'],
  });

  private readonly values = toSignal(this.form.valueChanges, { initialValue: this.form.getRawValue() });
  readonly preview = computed(() => {
    const v = this.values();
    const sp = Number(v.sellingPrice) || 0, pp = Number(v.purchasePrice) || 0, d = Number(v.discountPct) || 0;
    const net = round2(sp * (1 - d / 100));
    return {
      final: finalUnitPrice(sp, d, Number(v.gstPct) || 0),
      mrp: finalUnitPrice(sp, 0, Number(v.gstPct) || 0),
      margin: round2(net - pp),
      marginPct: net > 0 ? Math.round(((net - pp) / net) * 100) : 0,
      belowCost: pp > 0 && net < pp,
      discount: d,
    };
  });

  ngOnInit(): void {
    const id = this.id();
    if (!id) {
      this.form.patchValue({ categoryId: this.categories()[0]?.id ?? '', sku: this.suggestSku() });
      return;
    }
    const p = this.products.get(id);
    if (!p || p.shopId !== this.auth.shopId()) { this.notFound.set(true); return; }
    this.form.patchValue({ ...p, nameTe: p.nameTe ?? '', subcategory: p.subcategory ?? '', featured: !!p.featured });
    this.imageUrl.set(p.imageUrl);
  }

  private skuValidator(c: AbstractControl): ValidationErrors | null {
    const v = String(c.value ?? '').trim();
    return v && this.products.skuExists(this.auth.shopId(), v, this.id()) ? { skuTaken: true } : null;
  }

  private suggestSku(): string {
    return `89010${this.auth.shopId().slice(-3)}${String(Date.now()).slice(-4)}`;
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error(this.i18n.t('val.fixErrors'));
      document.querySelector('.ng-invalid:not(form)')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    const v = this.form.getRawValue();
    const data: ProductInput = {
      ...v,
      name: v.name.trim(),
      nameTe: v.nameTe.trim() || undefined,
      sku: v.sku.trim(),
      subcategory: v.subcategory.trim() || undefined,
      purchasePrice: Number(v.purchasePrice),
      sellingPrice: Number(v.sellingPrice),
      discountPct: Number(v.discountPct) || 0,
      gstPct: Number(v.gstPct),
      stock: Math.round(Number(v.stock)),
      minStock: Math.round(Number(v.minStock)),
      imageUrl: this.imageUrl(),
    };
    this.saving.set(true);
    const id = this.id();
    const req = id ? this.products.update(id, data) : this.products.create(this.auth.shopId(), data);
    req.subscribe({
      next: p => {
        this.saving.set(false);
        this.toast.success(this.i18n.t(id ? 'pm.updated' : 'pm.created'));
        this.router.navigate(['/owner/products', p.id]);
      },
      error: () => { this.saving.set(false); this.toast.error(this.i18n.t('common.error')); },
    });
  }
}
