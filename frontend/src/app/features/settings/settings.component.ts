import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { Lang } from '../../models';
import { AuthService } from '../../core/services/auth.service';
import { ShopService } from '../../core/services/shop.service';
import { MockDbService } from '../../core/services/mock-db.service';
import { ConfirmService, ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/i18n.pipes';
import { FieldErrorComponent } from '../../shared/components/field-error.component';
import { ImagePickerComponent } from '../../shared/components/image-picker.component';

const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

@Component({
  selector: 'app-settings',
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule, TranslatePipe, FieldErrorComponent, ImagePickerComponent],
  template: `
    <form [formGroup]="form" (ngSubmit)="save()" novalidate class="space-y-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="page-title">{{ 'set.title' | t }}</h1>
          <p class="page-subtitle">{{ 'set.subtitle' | t }}</p>
        </div>
        <button type="submit" class="btn-primary" [disabled]="saving() || form.pristine && !logoChanged()">
          @if (saving()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> } @else { <lucide-icon name="check" [size]="18" /> }
          {{ 'common.saveChanges' | t }}
        </button>
      </div>

      <div class="grid gap-6 xl:grid-cols-3">
        <div class="space-y-6 xl:col-span-2">
          <section class="card p-5 sm:p-6">
            <h2 class="mb-5 font-semibold text-slate-900">{{ 'set.profile' | t }}</h2>
            <div class="mb-5">
              <span class="label">{{ 'set.logo' | t }}</span>
              <app-image-picker [value]="logoUrl()" (valueChange)="logoUrl.set($event); logoChanged.set(true)" fallbackEmoji="🏪" [uploadLabel]="'pm.upload' | t" [removeLabel]="'pm.removeImage' | t" [maxSize]="256" />
            </div>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="label" for="sname">{{ 'set.shopName' | t }} *</label>
                <input id="sname" class="input" formControlName="name" />
                <app-field-error [control]="form.controls.name" />
              </div>
              <div>
                <label class="label" for="snameTe">{{ 'set.shopNameTe' | t }}</label>
                <input id="snameTe" class="input" formControlName="nameTe" lang="te" />
              </div>
              <div class="sm:col-span-2">
                <label class="label" for="addr">{{ 'set.address' | t }} *</label>
                <textarea id="addr" rows="2" class="input" formControlName="address"></textarea>
                <app-field-error [control]="form.controls.address" />
              </div>
              <div>
                <label class="label" for="phone">{{ 'set.phone' | t }} *</label>
                <input id="phone" class="input" formControlName="phone" inputmode="tel" />
                <app-field-error [control]="form.controls.phone" />
              </div>
              <div>
                <label class="label" for="hours">{{ 'set.hours' | t }}</label>
                <input id="hours" class="input" formControlName="openingHours" />
              </div>
            </div>
          </section>

          <section class="card p-5 sm:p-6">
            <h2 class="mb-5 font-semibold text-slate-900">{{ 'set.gst' | t }}</h2>
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label class="label" for="gstin">{{ 'set.gstin' | t }}</label>
                <input id="gstin" class="input font-mono uppercase" formControlName="gstin" maxlength="15" />
                @if (form.controls.gstin.touched && form.controls.gstin.errors?.['pattern']) { <p class="field-error">15-character GSTIN, e.g. 36ABCDE1234F1Z5</p> }
              </div>
              <div>
                <label class="label" for="cur">{{ 'set.currency' | t }}</label>
                <select id="cur" class="input" formControlName="currency"><option value="INR">₹ INR – Indian Rupee</option></select>
              </div>
            </div>
          </section>

          <section class="card p-5 sm:p-6">
            <h2 class="mb-5 font-semibold text-slate-900">{{ 'set.receipt' | t }}</h2>
            <div class="grid gap-4">
              <div>
                <label class="label" for="rh">{{ 'set.receiptHeader' | t }}</label>
                <input id="rh" class="input" formControlName="receiptHeader" />
              </div>
              <div>
                <label class="label" for="rf">{{ 'set.receiptFooter' | t }}</label>
                <input id="rf" class="input" formControlName="receiptFooter" />
              </div>
              <label class="flex cursor-pointer items-center gap-3 text-sm font-medium text-slate-700">
                <input type="checkbox" class="h-4 w-4 rounded accent-primary-600" formControlName="showGstOnReceipt" /> {{ 'set.showGst' | t }}
              </label>
            </div>
          </section>
        </div>

        <div class="space-y-6">
          <section class="card p-5 sm:p-6">
            <h2 class="mb-4 font-semibold text-slate-900">{{ 'set.language' | t }}</h2>
            <div class="grid grid-cols-2 gap-2">
              @for (l of langs; track l.key) {
                <label class="cursor-pointer">
                  <input type="radio" class="peer sr-only" formControlName="defaultLanguage" [value]="l.key" />
                  <span class="flex flex-col items-center rounded-xl border border-slate-200 p-3 text-sm font-semibold text-slate-600 transition peer-checked:border-primary-600 peer-checked:bg-primary-50 peer-checked:text-primary-700">
                    <span class="text-lg">{{ l.sample }}</span>{{ l.label }}
                  </span>
                </label>
              }
            </div>
          </section>

          <section class="card p-5 sm:p-6">
            <h2 class="mb-2 font-semibold text-slate-900">{{ 'set.qr' | t }}</h2>
            <p class="mb-4 font-mono text-sm text-slate-500">{{ 'qr.shopId' | t }}: {{ auth.shopId() }}</p>
            <a routerLink="/owner/qr" class="btn-outline w-full"><lucide-icon name="qr-code" [size]="16" /> {{ 'set.manageQr' | t }}</a>
          </section>

          <section class="card border-red-100 p-5 sm:p-6">
            <h2 class="mb-2 font-semibold text-slate-900">{{ 'set.demo' | t }}</h2>
            <p class="mb-4 text-sm text-slate-500">{{ 'set.resetText' | t }}</p>
            <button type="button" class="btn-outline w-full text-red-600!" (click)="reset()"><lucide-icon name="rotate-ccw" [size]="16" /> {{ 'set.reset' | t }}</button>
          </section>
        </div>
      </div>
    </form>
  `,
})
export class SettingsComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly shops = inject(ShopService);
  private readonly db = inject(MockDbService);
  private readonly confirm = inject(ConfirmService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  readonly langs: { key: Lang; label: string; sample: string }[] = [
    { key: 'en', label: 'English', sample: 'Aa' },
    { key: 'te', label: 'తెలుగు', sample: 'అ' },
  ];
  readonly saving = signal(false);
  readonly logoUrl = signal<string | undefined>(undefined);
  readonly logoChanged = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    nameTe: [''],
    address: ['', Validators.required],
    phone: ['', [Validators.required, Validators.minLength(10)]],
    gstin: ['', Validators.pattern(GSTIN)],
    openingHours: [''],
    currency: ['INR' as const],
    defaultLanguage: ['en' as Lang],
    receiptHeader: [''],
    receiptFooter: [''],
    showGstOnReceipt: [true],
  });

  ngOnInit(): void { this.load(); }

  private load(): void {
    const s = this.shops.getSettings(this.auth.shopId());
    if (!s) return;
    this.form.reset({ ...s, nameTe: s.nameTe ?? '' });
    this.logoUrl.set(s.logoUrl);
    this.logoChanged.set(false);
  }

  save(): void {
    this.form.controls.gstin.setValue(this.form.controls.gstin.value.toUpperCase().trim());
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.toast.error(this.i18n.t('val.fixErrors'));
      return;
    }
    const v = this.form.getRawValue();
    this.saving.set(true);
    this.shops.updateSettings(this.auth.shopId(), { ...v, nameTe: v.nameTe || undefined, logoUrl: this.logoUrl() }).subscribe(() => {
      this.saving.set(false);
      this.form.markAsPristine();
      this.logoChanged.set(false);
      this.toast.success(this.i18n.t('common.saved'));
    });
  }

  async reset(): Promise<void> {
    const ok = await this.confirm.ask({
      title: this.i18n.t('set.reset'), message: this.i18n.t('set.resetConfirm'), confirmText: this.i18n.t('set.reset'), danger: true,
    });
    if (!ok) return;
    this.db.reset();
    localStorage.removeItem('smart-retail.cart');
    this.load();
    this.toast.success(this.i18n.t('set.resetDone'));
    this.router.navigate(['/owner/dashboard']);
  }
}
