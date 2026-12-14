import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideAngularModule } from 'lucide-angular';
import { CustomerSummary } from '../../models';
import { AuthService } from '../../core/services/auth.service';
import { CustomerService } from '../../core/services/customer.service';
import { ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { TranslatePipe } from '../../core/i18n/i18n.pipes';
import { InrPipe, WhenPipe } from '../../shared/pipes/format.pipes';
import { DataTableComponent } from '../../shared/components/data-table.component';
import { PaginationComponent, paginate } from '../../shared/components/pagination.component';
import { SearchBarComponent } from '../../shared/components/search-bar.component';
import { ModalComponent } from '../../shared/components/modal.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { EmptyStateComponent } from '../../shared/components/feedback.components';
import { downloadCsv } from '../../shared/utils/csv';

type Sort = 'recent' | 'spent' | 'orders';

@Component({
  selector: 'app-customers',
  imports: [RouterLink, LucideAngularModule, TranslatePipe, InrPipe, WhenPipe, DataTableComponent, PaginationComponent,
    SearchBarComponent, ModalComponent, StatusBadgeComponent, EmptyStateComponent],
  template: `
    <div class="space-y-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 class="page-title">{{ 'cu.title' | t }}</h1>
          <p class="page-subtitle">{{ 'cu.subtitle' | t }}</p>
        </div>
        <button class="btn-outline" (click)="export()"><lucide-icon name="download" [size]="16" /> {{ 'common.export' | t }}</button>
      </div>

      <app-data-table>
        <div table-toolbar class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center">
          <div class="sm:w-80"><app-search-bar [value]="q()" (valueChange)="q.set($event); page.set(1)" [placeholder]="('common.name' | t) + ', ' + ('common.mobile' | t)" /></div>
          <select class="input w-auto! py-2! sm:ml-auto" [value]="sort()" (change)="sort.set($any($event.target).value)" [attr.aria-label]="'list.sort' | t">
            <option value="recent">{{ 'cu.lastPurchase' | t }}</option>
            <option value="spent">{{ 'cu.totalSpent' | t }}</option>
            <option value="orders">{{ 'cu.totalOrders' | t }}</option>
          </select>
        </div>
        @if (paged().length) {
          <table class="table">
            <thead><tr><th>{{ 'common.name' | t }}</th><th>{{ 'common.mobile' | t }}</th><th class="text-right">{{ 'cu.totalOrders' | t }}</th><th class="text-right">{{ 'cu.totalSpent' | t }}</th><th>{{ 'cu.lastPurchase' | t }}</th><th></th></tr></thead>
            <tbody>
              @for (c of paged(); track c.mobile) {
                <tr class="cursor-pointer" (click)="selected.set(c)">
                  <td>
                    <div class="flex items-center gap-3">
                      <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-50 text-sm font-bold text-primary-700">{{ initials(c.name) }}</span>
                      <span class="font-semibold text-slate-800">{{ c.name }}</span>
                    </div>
                  </td>
                  <td class="font-mono text-slate-600">{{ c.mobile }}</td>
                  <td class="text-right">{{ c.totalOrders }}</td>
                  <td class="text-right font-semibold">{{ c.totalAmount | inr }}</td>
                  <td class="whitespace-nowrap text-slate-600">{{ c.lastPurchase | when: 'relative' }}</td>
                  <td class="text-right"><lucide-icon name="chevron-right" [size]="18" class="text-slate-300" /></td>
                </tr>
              }
            </tbody>
          </table>
        } @else {
          <app-empty-state icon="users" [title]="'cu.empty' | t" />
        }
        <app-pagination table-footer [(page)]="page" [pageSize]="pageSize" [total]="filtered().length" />
      </app-data-table>
    </div>

    <app-modal variant="drawer" [open]="!!selected()" [title]="selected()?.name ?? ''" [subtitle]="selected()?.mobile ?? ''" (closed)="selected.set(null)">
      @if (selected(); as c) {
        <div class="mb-6 grid grid-cols-3 gap-3">
          <div class="rounded-xl bg-slate-50 p-3"><div class="text-xs text-slate-500">{{ 'cu.totalOrders' | t }}</div><div class="text-lg font-extrabold">{{ c.totalOrders }}</div></div>
          <div class="rounded-xl bg-slate-50 p-3"><div class="text-xs text-slate-500">{{ 'cu.totalSpent' | t }}</div><div class="text-lg font-extrabold">{{ c.totalAmount | inr }}</div></div>
          <div class="rounded-xl bg-slate-50 p-3"><div class="text-xs text-slate-500">{{ 'cu.lastPurchase' | t }}</div><div class="text-sm font-bold">{{ c.lastPurchase | when: 'date' }}</div></div>
        </div>
        <h3 class="mb-2 font-semibold text-slate-900">{{ 'cu.history' | t }}</h3>
        <ul class="divide-y divide-slate-100">
          @for (o of c.orders; track o.id) {
            <li>
              <a routerLink="/owner/orders" [queryParams]="{ open: o.id }" class="flex items-center gap-3 py-3 hover:bg-slate-50">
                <div class="flex-1">
                  <div class="font-mono text-sm font-semibold text-primary-700">{{ o.number }}</div>
                  <div class="text-xs text-slate-500">{{ o.createdAt | when }} · {{ o.items.length }} {{ 'common.items' | t }}</div>
                </div>
                <app-status-badge [status]="o.status" />
                <div class="w-20 text-right font-semibold">{{ o.grandTotal | inr }}</div>
              </a>
            </li>
          }
        </ul>
      }
    </app-modal>
  `,
})
export class CustomersComponent {
  private readonly auth = inject(AuthService);
  private readonly customers = inject(CustomerService);
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);

  readonly q = signal('');
  readonly sort = signal<Sort>('recent');
  readonly page = signal(1);
  readonly pageSize = 10;
  readonly selected = signal<CustomerSummary | null>(null);

  readonly all = computed(() => this.customers.list(this.auth.shopId()));
  readonly filtered = computed(() => {
    const q = this.q().trim().toLowerCase();
    const list = this.all().filter(c => !q || c.name.toLowerCase().includes(q) || c.mobile.includes(q));
    const s = this.sort();
    return [...list].sort((a, b) => s === 'spent' ? b.totalAmount - a.totalAmount : s === 'orders' ? b.totalOrders - a.totalOrders : b.lastPurchase.localeCompare(a.lastPurchase));
  });
  readonly paged = computed(() => paginate(this.filtered(), this.page(), this.pageSize));

  initials(n: string): string { return n.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase(); }

  export(): void {
    downloadCsv(`customers-${this.auth.shopId()}.csv`, ['Name', 'Mobile', 'Orders', 'Total purchase', 'Last purchase'],
      this.filtered().map(c => [c.name, c.mobile, c.totalOrders, c.totalAmount, c.lastPurchase.slice(0, 10)]));
    this.toast.success(this.i18n.t('rep.exported'));
  }
}
