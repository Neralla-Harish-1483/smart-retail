import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/i18n.pipes';
import { DEMO_OWNERS } from '../../core/data/seed';
import { FieldErrorComponent } from '../../shared/components/field-error.component';
import { LangToggleComponent } from '../../shared/components/lang-toggle.component';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, LucideAngularModule, TranslatePipe, FieldErrorComponent, LangToggleComponent],
  template: `
    <div class="grid min-h-dvh lg:grid-cols-2">
      <!-- Brand panel -->
      <div class="relative hidden overflow-hidden bg-gradient-to-br from-primary-700 via-primary-800 to-primary-900 p-12 text-white lg:flex lg:flex-col">
        <div class="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/5"></div>
        <div class="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-accent-500/20 blur-3xl"></div>
        <div class="relative flex items-center gap-3 text-lg font-bold">
          <span class="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15"><lucide-icon name="store" [size]="22" /></span>
          {{ 'app.name' | t }}
        </div>
        <div class="relative mt-auto max-w-md">
          <div class="mb-6 flex gap-3 text-5xl"><span>🍦</span><span>🛒</span><span>🧾</span></div>
          <h1 class="text-4xl font-extrabold leading-tight">{{ 'auth.sideTitle' | t }}</h1>
          <p class="mt-4 text-primary-100">{{ 'auth.sideText' | t }}</p>
          <div class="mt-10 grid grid-cols-3 gap-4 text-sm">
            @for (f of features; track f.icon) {
              <div class="rounded-2xl bg-white/10 p-4 ring-1 ring-white/10">
                <lucide-icon [name]="f.icon" [size]="22" class="text-accent-300" />
                <div class="mt-2 font-semibold">{{ f.key | t }}</div>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- Form -->
      <div class="flex flex-col bg-white px-6 py-8 sm:px-12">
        <div class="flex items-center justify-between">
          <a routerLink="/" class="inline-flex items-center gap-1 text-sm font-medium text-slate-500 hover:text-primary-700">
            <lucide-icon name="arrow-left" [size]="16" /> {{ 'owner.viewStore' | t }}
          </a>
          <app-lang-toggle />
        </div>
        <div class="mx-auto my-auto w-full max-w-sm py-10 animate-slide-up">
          <div class="mb-8 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary-600 lg:hidden"><lucide-icon name="store" [size]="26" /></div>
          <h2 class="text-2xl font-extrabold text-slate-900">{{ 'auth.title' | t }}</h2>
          <p class="mt-1 text-sm text-slate-500">{{ 'auth.subtitle' | t }}</p>

          <form [formGroup]="form" (ngSubmit)="submit()" class="mt-8 space-y-4" novalidate>
            @if (error()) {
              <div class="flex items-center gap-2 rounded-xl bg-red-50 p-3 text-sm font-medium text-red-700 ring-1 ring-red-200" role="alert">
                <lucide-icon name="circle-alert" [size]="16" /> {{ 'auth.invalid' | t }}
              </div>
            }
            <div>
              <label class="label" for="email">{{ 'auth.email' | t }}</label>
              <input id="email" type="email" class="input" formControlName="email" autocomplete="username" />
              <app-field-error [control]="form.controls.email" />
            </div>
            <div>
              <label class="label" for="password">{{ 'auth.password' | t }}</label>
              <div class="relative">
                <input id="password" [type]="showPw() ? 'text' : 'password'" class="input pr-11!" formControlName="password" autocomplete="current-password" />
                <button type="button" class="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-400 hover:text-slate-600" (click)="showPw.set(!showPw())" aria-label="Show password">
                  <lucide-icon [name]="showPw() ? 'eye-off' : 'eye'" [size]="18" />
                </button>
              </div>
              <app-field-error [control]="form.controls.password" />
            </div>
            <button type="submit" class="btn-primary w-full py-3!" [disabled]="loading()">
              @if (loading()) { <span class="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"></span> {{ 'auth.signingIn' | t }} }
              @else { {{ 'auth.signIn' | t }} <lucide-icon name="arrow-right" [size]="16" /> }
            </button>
          </form>

          <div class="mt-8 rounded-2xl border border-dashed border-slate-300 p-4">
            <div class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{{ 'auth.demo' | t }}</div>
            @for (o of demo; track o.email) {
              <button type="button" class="flex w-full items-center justify-between rounded-lg px-2 py-2 text-left text-sm hover:bg-slate-50" (click)="fill(o.email, o.password)">
                <span><span class="font-medium text-slate-800">{{ o.email }}</span> <span class="text-slate-400">/ {{ o.password }}</span></span>
                <span class="badge bg-primary-50 text-primary-700">{{ o.shopId }}</span>
              </button>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly demo = DEMO_OWNERS;
  readonly features = [
    { icon: 'qr-code', key: 'owner.qr' },
    { icon: 'receipt', key: 'owner.pos' },
    { icon: 'chart-column', key: 'owner.reports' },
  ];
  readonly loading = signal(false);
  readonly error = signal(false);
  readonly showPw = signal(false);

  readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  fill(email: string, password: string): void {
    this.form.setValue({ email, password });
    this.error.set(false);
  }

  submit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading.set(true);
    this.error.set(false);
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: user => {
        this.loading.set(false);
        this.toast.success(this.i18n.t('auth.welcome', { name: user.name }));
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl');
        this.router.navigateByUrl(returnUrl?.startsWith('/owner') ? returnUrl : '/owner/dashboard');
      },
      error: () => { this.loading.set(false); this.error.set(true); },
    });
  }
}
