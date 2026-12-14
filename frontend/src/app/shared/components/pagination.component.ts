import { Component, computed, input, model } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { TranslatePipe } from '../../core/i18n/i18n.pipes';

@Component({
  selector: 'app-pagination',
  imports: [LucideAngularModule, TranslatePipe],
  template: `
    @if (total() > 0) {
      <div class="flex flex-col items-center justify-between gap-3 px-4 py-3 text-sm text-slate-500 sm:flex-row">
        <span>{{ 'common.showing' | t: { from: from(), to: to(), n: total() } }}</span>
        @if (pages() > 1) {
          <div class="flex items-center gap-1">
            <button class="icon-btn h-8! w-8!" [disabled]="page() <= 1" (click)="page.set(page() - 1)" [attr.aria-label]="'common.prev' | t">
              <lucide-icon name="chevron-left" [size]="16" />
            </button>
            @for (p of visible(); track $index) {
              @if (p === 0) {
                <span class="px-1">…</span>
              } @else {
                <button class="h-8 min-w-8 rounded-lg px-2 font-medium transition"
                        [class]="p === page() ? 'bg-primary-600 text-white' : 'hover:bg-slate-100 text-slate-600'"
                        (click)="page.set(p)">{{ p }}</button>
              }
            }
            <button class="icon-btn h-8! w-8!" [disabled]="page() >= pages()" (click)="page.set(page() + 1)" [attr.aria-label]="'common.next' | t">
              <lucide-icon name="chevron-right" [size]="16" />
            </button>
          </div>
        }
      </div>
    }
  `,
})
export class PaginationComponent {
  readonly page = model(1);
  readonly pageSize = input(10);
  readonly total = input(0);
  readonly pages = computed(() => Math.max(1, Math.ceil(this.total() / this.pageSize())));
  readonly from = computed(() => Math.min(this.total(), (this.page() - 1) * this.pageSize() + 1));
  readonly to = computed(() => Math.min(this.total(), this.page() * this.pageSize()));
  /** Page numbers with 0 as an ellipsis marker. */
  readonly visible = computed(() => {
    const n = this.pages(), c = this.page();
    if (n <= 7) return Array.from({ length: n }, (_, i) => i + 1);
    const set = [1, n, c - 1, c, c + 1].filter(p => p >= 1 && p <= n);
    const sorted = [...new Set(set)].sort((a, b) => a - b);
    const out: number[] = [];
    sorted.forEach((p, i) => { if (i && p - sorted[i - 1] > 1) out.push(0); out.push(p); });
    return out;
  });
}

/** Slice helper used with <app-pagination>. */
export function paginate<T>(rows: T[], page: number, size: number): T[] {
  return rows.slice((page - 1) * size, page * size);
}
