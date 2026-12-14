import { Component, computed, input } from '@angular/core';
import { InrPipe } from '../pipes/format.pipes';

export interface BarDatum { label: string; value: number; }

/** Lightweight responsive bar chart (no chart library needed). */
@Component({
  selector: 'app-bar-chart',
  imports: [InrPipe],
  template: `
    <div class="flex h-full flex-col">
      <div class="relative flex flex-1 items-end gap-1 sm:gap-1.5">
        <!-- grid lines -->
        <div class="pointer-events-none absolute inset-0 flex flex-col justify-between">
          @for (g of [0,1,2,3]; track g) { <div class="border-t border-dashed border-slate-100"></div> }
        </div>
        @for (d of data(); track $index) {
          <div class="group relative flex h-full flex-1 flex-col justify-end">
            <div class="pointer-events-none absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-lg bg-slate-900 px-2 py-1 text-xs font-semibold text-white opacity-0 shadow transition group-hover:opacity-100">
              {{ d.value | inr }}
            </div>
            <div class="w-full rounded-t-md transition-all duration-500 group-hover:opacity-90"
                 [class]="$index === highlight() ? 'bg-accent-500' : 'bg-primary-500/85 group-hover:bg-primary-600'"
                 [style.height.%]="max() ? Math.max(d.value ? 3 : 0, (d.value / max()) * 100) : 0"
                 [attr.aria-label]="d.label + ': ' + (d.value | inr)"></div>
          </div>
        }
      </div>
      <div class="mt-2 flex gap-1 sm:gap-1.5">
        @for (d of data(); track $index) {
          <div class="flex-1 truncate text-center text-[10px] font-medium text-slate-400 sm:text-xs"
               [class.invisible]="data().length > 14 && $index % 3 !== 0">{{ d.label }}</div>
        }
      </div>
    </div>
  `,
  host: { class: 'block' },
})
export class BarChartComponent {
  protected readonly Math = Math;
  readonly data = input<BarDatum[]>([]);
  readonly highlight = input(-1);
  readonly max = computed(() => Math.max(0, ...this.data().map(d => d.value)));
}
