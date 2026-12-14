import { Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-qty-stepper',
  imports: [LucideAngularModule],
  template: `
    <div class="inline-flex items-center rounded-xl border border-slate-200 bg-white"
         [class.h-8]="size() === 'sm'" [class.h-10]="size() !== 'sm'">
      <button type="button" class="flex h-full w-8 items-center justify-center rounded-l-xl text-slate-600 transition hover:bg-slate-100 disabled:opacity-40"
              [disabled]="value() <= min()" (click)="change.emit(value() - 1)" aria-label="Decrease quantity">
        <lucide-icon name="minus" [size]="14" />
      </button>
      <input type="number" class="h-full w-10 border-x border-slate-200 bg-transparent text-center text-sm font-semibold [appearance:textfield] focus:outline-none [&::-webkit-inner-spin-button]:appearance-none"
             [value]="value()" [min]="min()" [max]="max()" aria-label="Quantity"
             (change)="onInput($event)" />
      <button type="button" class="flex h-full w-8 items-center justify-center rounded-r-xl text-slate-600 transition hover:bg-slate-100 disabled:opacity-40"
              [disabled]="value() >= max()" (click)="change.emit(value() + 1)" aria-label="Increase quantity">
        <lucide-icon name="plus" [size]="14" />
      </button>
    </div>
  `,
})
export class QtyStepperComponent {
  readonly value = input(1);
  readonly min = input(1);
  readonly max = input(99);
  readonly size = input<'sm' | 'md'>('md');
  readonly change = output<number>();

  onInput(e: Event): void {
    const el = e.target as HTMLInputElement;
    const n = Math.round(Number(el.value));
    const clamped = Math.max(this.min(), Math.min(this.max(), Number.isFinite(n) ? n : this.min()));
    el.value = String(clamped);
    this.change.emit(clamped);
  }
}
