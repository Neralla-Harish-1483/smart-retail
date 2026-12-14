import { Component, input, output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

/** Centered dialog (variant="dialog") or right-side drawer (variant="drawer"). */
@Component({
  selector: 'app-modal',
  imports: [LucideAngularModule],
  template: `
    @if (open()) {
      <div class="fixed inset-0 z-[80] flex bg-slate-900/40 backdrop-blur-[2px] animate-fade-in"
           [class]="variant() === 'drawer' ? 'justify-end' : 'items-end justify-center p-0 sm:items-center sm:p-4'"
           (click)="closed.emit()" (keydown.escape)="closed.emit()">
        <div role="dialog" aria-modal="true" [attr.aria-label]="title()" (click)="$event.stopPropagation()"
             class="flex max-h-full w-full flex-col bg-white shadow-lift"
             [class]="variant() === 'drawer'
               ? 'h-full animate-slide-in-right ' + (width() || 'max-w-xl')
               : 'max-h-[92vh] rounded-t-2xl animate-slide-up sm:rounded-2xl ' + (width() || 'max-w-lg')">
          <header class="flex items-center justify-between gap-4 border-b border-slate-100 px-5 py-4">
            <div class="min-w-0">
              <h2 class="truncate text-lg font-semibold text-slate-900">{{ title() }}</h2>
              @if (subtitle()) { <p class="truncate text-sm text-slate-500">{{ subtitle() }}</p> }
            </div>
            <button class="icon-btn shrink-0" (click)="closed.emit()" aria-label="Close">
              <lucide-icon name="x" [size]="20" />
            </button>
          </header>
          <div class="flex-1 overflow-y-auto px-5 py-5"><ng-content /></div>
          <ng-content select="[modal-footer]" />
        </div>
      </div>
    }
  `,
})
export class ModalComponent {
  readonly open = input(false);
  readonly title = input('');
  readonly subtitle = input('');
  readonly variant = input<'dialog' | 'drawer'>('dialog');
  readonly width = input('');
  readonly closed = output<void>();
}
