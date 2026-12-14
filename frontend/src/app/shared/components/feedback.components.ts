import { Component, inject, input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ConfirmService, ToastService } from '../../core/services/ui.service';
import { TranslatePipe } from '../../core/i18n/i18n.pipes';

@Component({
  selector: 'app-spinner',
  template: `
    <div class="flex flex-col items-center justify-center gap-3 py-10 text-slate-500" role="status">
      <span class="h-8 w-8 animate-spin rounded-full border-[3px] border-primary-100 border-t-primary-600"></span>
      @if (label()) { <span class="text-sm">{{ label() }}</span> }
    </div>
  `,
})
export class SpinnerComponent {
  readonly label = input('');
}

@Component({
  selector: 'app-empty-state',
  imports: [LucideAngularModule],
  template: `
    <div class="flex flex-col items-center justify-center px-6 py-14 text-center animate-fade-in">
      <div class="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 text-primary-600">
        <lucide-icon [name]="icon()" [size]="30" />
      </div>
      <h3 class="text-base font-semibold text-slate-900">{{ title() }}</h3>
      @if (text()) { <p class="mt-1 max-w-sm text-sm text-slate-500">{{ text() }}</p> }
      <div class="mt-5"><ng-content /></div>
    </div>
  `,
})
export class EmptyStateComponent {
  readonly icon = input('package');
  readonly title = input('');
  readonly text = input('');
}

@Component({
  selector: 'app-toasts',
  imports: [LucideAngularModule],
  template: `
    <div class="pointer-events-none fixed inset-x-0 top-4 z-[100] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end"
         aria-live="polite">
      @for (t of toast.toasts(); track t.id) {
        <div class="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border bg-white px-4 py-3 shadow-lift animate-slide-up"
             [class]="border[t.kind]" role="status">
          <lucide-icon [name]="icons[t.kind]" [size]="20" [class]="color[t.kind]" class="mt-0.5 shrink-0" />
          <p class="flex-1 text-sm font-medium text-slate-700">{{ t.message }}</p>
          <button class="text-slate-400 hover:text-slate-600" (click)="toast.dismiss(t.id)" aria-label="Dismiss">
            <lucide-icon name="x" [size]="16" />
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastsComponent {
  readonly toast = inject(ToastService);
  readonly icons = { success: 'circle-check', error: 'circle-x', info: 'info', warning: 'triangle-alert' };
  readonly color = { success: 'text-primary-600', error: 'text-red-600', info: 'text-sky-600', warning: 'text-accent-500' };
  readonly border = { success: 'border-primary-200', error: 'border-red-200', info: 'border-sky-200', warning: 'border-accent-200' };
}

@Component({
  selector: 'app-confirm-dialog',
  imports: [LucideAngularModule, TranslatePipe],
  template: `
    @if (confirm.current(); as c) {
      <div class="fixed inset-0 z-[90] flex items-end justify-center bg-slate-900/40 p-4 backdrop-blur-[2px] animate-fade-in sm:items-center"
           (click)="confirm.close(false)" (keydown.escape)="confirm.close(false)">
        <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-lift animate-slide-up" role="alertdialog" aria-modal="true"
             [attr.aria-label]="c.title" (click)="$event.stopPropagation()">
          <div class="flex gap-4">
            <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
                 [class]="c.danger ? 'bg-red-50 text-red-600' : 'bg-primary-50 text-primary-600'">
              <lucide-icon [name]="c.danger ? 'triangle-alert' : 'circle-help'" [size]="22" />
            </div>
            <div>
              <h2 class="text-lg font-semibold text-slate-900">{{ c.title }}</h2>
              <p class="mt-1 text-sm text-slate-500">{{ c.message }}</p>
            </div>
          </div>
          <div class="mt-6 flex justify-end gap-2">
            <button class="btn-outline" (click)="confirm.close(false)">{{ c.cancelText || ('common.cancel' | t) }}</button>
            <button [class]="c.danger ? 'btn-danger' : 'btn-primary'" (click)="confirm.close(true)" autofocus>
              {{ c.confirmText || ('common.confirm' | t) }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ConfirmDialogComponent {
  readonly confirm = inject(ConfirmService);
}
