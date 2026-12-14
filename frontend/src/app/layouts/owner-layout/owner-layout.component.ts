import { Component, computed, inject, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { LucideAngularModule } from 'lucide-angular';
import { AuthService } from '../../core/services/auth.service';
import { ShopService } from '../../core/services/shop.service';
import { MockDbService } from '../../core/services/mock-db.service';
import { DashboardService } from '../../core/services/dashboard.service';
import { ConfirmService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { LocalNamePipe, TranslatePipe } from '../../core/i18n/i18n.pipes';
import { LangToggleComponent } from '../../shared/components/lang-toggle.component';

export const OWNER_MENU = [
  { key: 'owner.dashboard', icon: 'layout-dashboard', path: 'dashboard' },
  { key: 'owner.products', icon: 'package', path: 'products' },
  { key: 'owner.categories', icon: 'tags', path: 'categories' },
  { key: 'owner.inventory', icon: 'warehouse', path: 'inventory' },
  { key: 'owner.orders', icon: 'clipboard-list', path: 'orders' },
  { key: 'owner.pos', icon: 'receipt', path: 'pos' },
  { key: 'owner.customers', icon: 'users', path: 'customers' },
  { key: 'owner.reports', icon: 'chart-column', path: 'reports' },
  { key: 'owner.qr', icon: 'qr-code', path: 'qr' },
  { key: 'owner.settings', icon: 'settings', path: 'settings' },
];

@Component({
  selector: 'app-owner-layout',
  imports: [NgTemplateOutlet, RouterOutlet, RouterLink, RouterLinkActive, LucideAngularModule, TranslatePipe, LocalNamePipe, LangToggleComponent],
  templateUrl: './owner-layout.component.html',
})
export class OwnerLayoutComponent {
  readonly auth = inject(AuthService);
  private readonly shops = inject(ShopService);
  private readonly db = inject(MockDbService);
  private readonly dash = inject(DashboardService);
  private readonly confirm = inject(ConfirmService);
  private readonly i18n = inject(I18nService);
  private readonly router = inject(Router);

  readonly menu = OWNER_MENU;
  readonly mobileOpen = signal(false);
  readonly collapsed = signal(localStorage.getItem('smart-retail.sidebar') === 'collapsed');

  readonly shop = computed(() => { this.db.db(); return this.shops.getShop(this.auth.shopId()); });
  readonly alerts = computed(() => {
    const s = this.dash.summary(this.auth.shopId(), 'today');
    return { pending: s.pending, low: s.lowStock };
  });
  readonly initials = computed(() =>
    (this.auth.user()?.name ?? '?').split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase());

  constructor() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.mobileOpen.set(false));
  }

  toggleCollapse(): void {
    this.collapsed.update(v => !v);
    localStorage.setItem('smart-retail.sidebar', this.collapsed() ? 'collapsed' : 'open');
  }

  async logout(): Promise<void> {
    const ok = await this.confirm.ask({
      title: this.i18n.t('owner.logout'),
      message: this.i18n.t('owner.logoutConfirm'),
      confirmText: this.i18n.t('owner.logout'),
    });
    if (!ok) return;
    this.auth.logout();
    this.router.navigate(['/owner/login']);
  }
}
