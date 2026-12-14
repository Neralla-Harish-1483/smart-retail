import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { TranslatePipe } from '../../core/i18n/i18n.pipes';
import { LangToggleComponent } from '../../shared/components/lang-toggle.component';

@Component({
  selector: 'app-shop-not-found',
  imports: [RouterLink, LucideAngularModule, TranslatePipe, LangToggleComponent],
  template: `
    <div class="flex min-h-dvh flex-col items-center justify-center bg-gradient-to-br from-primary-50 via-white to-accent-50 px-6 text-center">
      <div class="absolute right-4 top-4"><app-lang-toggle /></div>
      <div class="flex h-20 w-20 items-center justify-center rounded-3xl bg-white text-primary-600 shadow-lift">
        <lucide-icon name="qr-code" [size]="40" />
      </div>
      <h1 class="mt-6 text-2xl font-extrabold text-slate-900">{{ 'store.shopNotFound' | t }}</h1>
      <p class="mt-2 max-w-md text-slate-500">{{ 'store.shopNotFoundText' | t }}</p>
      <div class="mt-8 flex flex-wrap justify-center gap-3">
        <a routerLink="/" class="btn-primary">{{ 'common.goHome' | t }}</a>
        <a routerLink="/owner/login" class="btn-outline">{{ 'nav.ownerLogin' | t }}</a>
      </div>
    </div>
  `,
})
export class ShopNotFoundComponent {}
