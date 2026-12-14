import { Component, computed, effect, inject, signal } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { QRService } from '../../core/services/qr.service';
import { ShopService } from '../../core/services/shop.service';
import { MockDbService } from '../../core/services/mock-db.service';
import { ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/i18n.pipes';
import { SpinnerComponent } from '../../shared/components/feedback.components';

@Component({
  selector: 'app-qr-management',
  imports: [LucideAngularModule, TranslatePipe, SpinnerComponent],
  template: `
    <div class="space-y-6">
      <div>
        <h1 class="page-title">{{ 'qr.title' | t }}</h1>
        <p class="page-subtitle">{{ 'qr.subtitle' | t }}</p>
      </div>

      <div class="grid gap-6 lg:grid-cols-[minmax(0,420px)_1fr]">
        <!-- Poster (printable) -->
        <div class="print-area card overflow-hidden">
          <div class="bg-gradient-to-br from-primary-600 to-primary-800 px-6 py-6 text-center text-white">
            <div class="text-4xl">{{ shop()?.logoEmoji }}</div>
            <div class="mt-2 text-lg font-extrabold">{{ shop()?.name }}</div>
            @if (shop()?.nameTe) { <div class="text-sm text-primary-100" lang="te">{{ shop()?.nameTe }}</div> }
          </div>
          <div class="flex flex-col items-center px-6 py-8">
            <div class="text-sm font-bold uppercase tracking-widest text-accent-600">{{ 'qr.scanToOrder' | t }}</div>
            <div class="mt-4 rounded-2xl bg-white p-3 ring-1 ring-slate-200">
              @if (dataUrl()) { <img [src]="dataUrl()" alt="Shop QR code" class="h-64 w-64" /> }
              @else { <div class="flex h-64 w-64 items-center justify-center"><app-spinner /></div> }
            </div>
            <div class="mt-4 font-mono text-sm text-slate-500">{{ 'qr.shopId' | t }}: {{ auth.shopId() }}</div>
            <div class="mt-1 text-center text-xs text-slate-400">ఆర్డర్ చేయడానికి స్కాన్ చేయండి · Scan to order</div>
          </div>
        </div>

        <div class="space-y-6">
          <section class="card p-5 sm:p-6">
            <label class="label" for="url">{{ 'qr.url' | t }}</label>
            <div class="flex gap-2">
              <input id="url" class="input font-mono text-sm" [value]="url()" readonly (focus)="$any($event.target).select()" />
              <button class="btn-outline shrink-0" (click)="copy()"><lucide-icon name="copy" [size]="16" /> <span class="hidden sm:inline">{{ 'qr.copy' | t }}</span></button>
            </div>
            <div class="mt-5 flex flex-wrap gap-2">
              <button class="btn-primary" [disabled]="!dataUrl()" (click)="download()"><lucide-icon name="download" [size]="16" /> {{ 'qr.downloadPng' | t }}</button>
              <button class="btn-outline" (click)="print()"><lucide-icon name="printer" [size]="16" /> {{ 'qr.printPoster' | t }}</button>
              <a class="btn-ghost" [href]="url()" target="_blank" rel="noopener"><lucide-icon name="external-link" [size]="16" /> {{ 'qr.open' | t }}</a>
            </div>
          </section>

          <section class="card p-5 sm:p-6">
            <h2 class="mb-4 flex items-center gap-2 font-semibold text-slate-900"><lucide-icon name="lightbulb" [size]="18" class="text-accent-500" /> {{ 'qr.tips' | t }}</h2>
            <ul class="space-y-3 text-sm text-slate-600">
              @for (tip of ['qr.tip1', 'qr.tip2', 'qr.tip3']; track tip) {
                <li class="flex gap-3"><lucide-icon name="circle-check" [size]="18" class="mt-px shrink-0 text-primary-600" /> {{ tip | t }}</li>
              }
            </ul>
          </section>
        </div>
      </div>
    </div>
  `,
})
export class QrManagementComponent {
  readonly auth = inject(AuthService);
  private readonly qr = inject(QRService);
  private readonly shops = inject(ShopService);
  private readonly db = inject(MockDbService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly shop = computed(() => { this.db.db(); return this.shops.getShop(this.auth.shopId()); });
  readonly url = computed(() => this.qr.shopUrl(this.auth.shopId()));
  readonly dataUrl = signal('');

  constructor() {
    effect(() => {
      const url = this.url();
      this.qr.toDataUrl(url, 640).then(d => this.dataUrl.set(d));
    });
  }

  async copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.url());
      this.toast.success(this.i18n.t('qr.copied'));
    } catch {
      this.toast.error(this.i18n.t('common.error'));
    }
  }

  download(): void { this.qr.download(this.dataUrl(), `shop-qr-${this.auth.shopId()}.png`); }
  print(): void { window.print(); }
}
