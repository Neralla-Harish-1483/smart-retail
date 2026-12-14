import { Component, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { CartService } from '../../core/services/cart.service';
import { StoreContextService } from '../../core/services/store-context.service';
import { LocalNamePipe, TranslatePipe } from '../../core/i18n/i18n.pipes';
import { LangToggleComponent } from '../../shared/components/lang-toggle.component';
import { SearchBarComponent } from '../../shared/components/search-bar.component';

@Component({
  selector: 'app-customer-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, LucideAngularModule, TranslatePipe, LocalNamePipe,
    LangToggleComponent, SearchBarComponent],
  templateUrl: './customer-layout.component.html',
})
export class CustomerLayoutComponent {
  readonly ctx = inject(StoreContextService);
  readonly cart = inject(CartService);
  private readonly router = inject(Router);
  readonly search = signal('');

  readonly nav = [
    { key: 'nav.home', icon: 'house', path: '', exact: true },
    { key: 'nav.categories', icon: 'layout-grid', path: 'categories', exact: false },
    { key: 'nav.myOrders', icon: 'receipt-text', path: 'orders', exact: false },
    { key: 'nav.cart', icon: 'shopping-cart', path: 'cart', exact: false },
  ];

  constructor() {
    inject(ActivatedRoute).paramMap.pipe(takeUntilDestroyed()).subscribe(p => {
      this.ctx.shopId.set((p.get('shopId') ?? '').toUpperCase());
    });
  }

  base(path = ''): string[] {
    return ['/shop', this.ctx.shopId(), ...(path ? [path] : [])];
  }

  submitSearch(q: string): void {
    this.router.navigate(this.base('products'), { queryParams: { q: q.trim() || null } });
  }
}
