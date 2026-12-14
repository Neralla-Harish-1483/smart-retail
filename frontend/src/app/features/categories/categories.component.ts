import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { Category } from '../../models';
import { AuthService } from '../../core/services/auth.service';
import { CategoryService } from '../../core/services/category.service';
import { ConfirmService, ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/i18n.pipes';
import { ModalComponent } from '../../shared/components/modal.component';
import { FieldErrorComponent } from '../../shared/components/field-error.component';
import { ImagePickerComponent } from '../../shared/components/image-picker.component';
import { SearchBarComponent } from '../../shared/components/search-bar.component';
import { EmptyStateComponent } from '../../shared/components/feedback.components';

const CAT_EMOJIS = ['🍦', '🥛', '🌾', '🍿', '🥤', '🍫', '🧊', '🧴', '🍎', '🥦', '🍞', '🥚', '🍗', '🐟', '🧂', '🍬', '🍰', '🧁', '🍜', '🧹', '💊', '🧸', '📚', '📦'];

@Component({
  selector: 'app-categories',
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule, TranslatePipe, ModalComponent,
    FieldErrorComponent, ImagePickerComponent, SearchBarComponent, EmptyStateComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="page-title">{{ 'cm.title' | t }}</h1>
          <p class="page-subtitle">{{ 'cm.subtitle' | t }}</p>
        </div>
        <div class="flex w-full gap-2 sm:w-auto">
          <div class="flex-1 sm:w-64"><app-search-bar [(value)]="q" [placeholder]="'common.search' | t" /></div>
          <button class="btn-primary shrink-0" (click)="openForm()"><lucide-icon name="plus" [size]="18" /> {{ 'cm.add' | t }}</button>
        </div>
      </div>

      @if (filtered().length) {
        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          @for (c of filtered(); track c.id) {
            <div class="card group flex flex-col p-5 transition hover:shadow-lift" [class.opacity-60]="!c.active">
              <div class="flex items-start gap-4">
                <span class="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-primary-50 to-primary-100 text-4xl">
                  @if (c.imageUrl) { <img [src]="c.imageUrl" alt="" class="h-full w-full object-cover" /> } @else { {{ c.emoji }} }
                </span>
                <div class="min-w-0 flex-1">
                  <h3 class="truncate font-semibold text-slate-900">{{ c.name }}</h3>
                  <p class="truncate text-sm text-slate-500" lang="te">{{ c.nameTe || '—' }}</p>
                  <a routerLink="/owner/products" class="mt-1 inline-block text-xs font-medium text-primary-700 hover:underline">{{ 'cm.products' | t: { n: count(c.id) } }}</a>
                </div>
              </div>
              <div class="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <button role="switch" [attr.aria-checked]="c.active" (click)="toggle(c)" class="flex items-center gap-2 text-sm font-medium text-slate-600">
                  <span class="relative inline-flex h-5 w-9 items-center rounded-full transition" [class]="c.active ? 'bg-primary-600' : 'bg-slate-300'">
                    <span class="inline-block h-4 w-4 rounded-full bg-white shadow transition" [class]="c.active ? 'translate-x-4' : 'translate-x-0.5'"></span>
                  </span>
                  {{ (c.active ? 'common.active' : 'common.inactive') | t }}
                </button>
                <div class="flex gap-1">
                  <button class="icon-btn h-8! w-8!" (click)="openForm(c)" [attr.aria-label]="'common.edit' | t"><lucide-icon name="pencil" [size]="16" /></button>
                  <button class="icon-btn h-8! w-8! hover:bg-red-50! hover:text-red-600!" (click)="remove(c)" [attr.aria-label]="'common.delete' | t"><lucide-icon name="trash-2" [size]="16" /></button>
                </div>
              </div>
            </div>
          }
        </div>
      } @else {
        <div class="card"><app-empty-state icon="tags" [title]="'common.noResults' | t" /></div>
      }
    </div>

    <app-modal [open]="formOpen()" [title]="(editing() ? 'cm.edit' : 'cm.add') | t" (closed)="formOpen.set(false)">
      <form [formGroup]="form" (ngSubmit)="save()" id="catForm" class="space-y-4" novalidate>
        <div>
          <label class="label" for="cname">{{ 'cm.name' | t }} *</label>
          <input id="cname" class="input" formControlName="name" />
          <app-field-error [control]="form.controls.name" />
        </div>
        <div>
          <label class="label" for="cnameTe">{{ 'cm.nameTe' | t }}</label>
          <input id="cnameTe" class="input" formControlName="nameTe" lang="te" />
        </div>
        <div>
          <span class="label">{{ 'cm.icon' | t }}</span>
          <div class="grid grid-cols-8 gap-1.5">
            @for (e of emojis; track e) {
              <button type="button" class="flex aspect-square items-center justify-center rounded-lg text-xl transition hover:bg-slate-100"
                      [class]="form.controls.emoji.value === e ? 'bg-primary-50 ring-2 ring-primary-500' : ''" (click)="form.controls.emoji.setValue(e)">{{ e }}</button>
            }
          </div>
        </div>
        <div>
          <span class="label">{{ 'cm.image' | t }}</span>
          <app-image-picker [(value)]="imageUrl" [fallbackEmoji]="form.controls.emoji.value" [uploadLabel]="'pm.upload' | t" [removeLabel]="'pm.removeImage' | t" [maxSize]="320" />
        </div>
        <label class="flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-700">
          <input type="checkbox" class="h-4 w-4 rounded accent-primary-600" formControlName="active" /> {{ 'common.active' | t }}
        </label>
      </form>
      <div modal-footer class="flex justify-end gap-2 border-t border-slate-100 px-5 py-4">
        <button type="button" class="btn-outline" (click)="formOpen.set(false)">{{ 'common.cancel' | t }}</button>
        <button type="submit" form="catForm" class="btn-primary" [disabled]="saving()">{{ 'common.save' | t }}</button>
      </div>
    </app-modal>
  `,
})
export class CategoriesComponent {
  private readonly auth = inject(AuthService);
  private readonly categories = inject(CategoryService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly emojis = CAT_EMOJIS;
  readonly q = signal('');
  readonly formOpen = signal(false);
  readonly editing = signal<Category | null>(null);
  readonly saving = signal(false);
  readonly imageUrl = signal<string | undefined>(undefined);

  readonly filtered = computed(() => {
    const q = this.q().trim().toLowerCase();
    return this.categories.list(this.auth.shopId())
      .filter(c => !q || c.name.toLowerCase().includes(q) || (c.nameTe ?? '').includes(q));
  });

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    nameTe: [''],
    emoji: ['📦'],
    active: [true],
  });

  count(id: string): number { return this.categories.productCount(id); }

  openForm(c?: Category): void {
    this.editing.set(c ?? null);
    this.form.reset({ name: c?.name ?? '', nameTe: c?.nameTe ?? '', emoji: c?.emoji ?? '📦', active: c?.active ?? true });
    this.imageUrl.set(c?.imageUrl);
    this.formOpen.set(true);
  }

  save(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const data = { name: v.name.trim(), nameTe: v.nameTe.trim() || undefined, emoji: v.emoji, active: v.active, imageUrl: this.imageUrl() };
    this.saving.set(true);
    const c = this.editing();
    (c ? this.categories.update(c.id, data) : this.categories.create(this.auth.shopId(), data)).subscribe(() => {
      this.saving.set(false);
      this.formOpen.set(false);
      this.toast.success(this.i18n.t('common.saved'));
    });
  }

  toggle(c: Category): void {
    this.categories.update(c.id, { active: !c.active }).subscribe();
  }

  async remove(c: Category): Promise<void> {
    if (this.count(c.id) > 0) {
      this.toast.warning(this.i18n.t('cm.inUse'));
      return;
    }
    const ok = await this.confirm.ask({
      title: this.i18n.t('cm.deleteTitle'), message: this.i18n.t('cm.deleteText', { name: c.name }),
      confirmText: this.i18n.t('common.delete'), danger: true,
    });
    if (!ok) return;
    this.categories.delete(c.id).subscribe({
      next: () => this.toast.success(this.i18n.t('common.deleted')),
      error: () => this.toast.error(this.i18n.t('cm.inUse')),
    });
  }
}
