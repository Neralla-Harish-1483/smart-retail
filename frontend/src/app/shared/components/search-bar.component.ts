import { Component, ElementRef, input, model, output, viewChild } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';

@Component({
  selector: 'app-search-bar',
  imports: [LucideAngularModule],
  template: `
    <div class="relative">
      <lucide-icon name="search" [size]="18" class="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input #box type="search" [placeholder]="placeholder()" [value]="value()" [attr.aria-label]="placeholder()"
             class="input pl-10! pr-9! [&::-webkit-search-cancel-button]:hidden"
             (input)="value.set(box.value)" (keydown.enter)="enter.emit(box.value)" />
      @if (value()) {
        <button type="button" class="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                (click)="value.set(''); box.focus()" aria-label="Clear search">
          <lucide-icon name="x" [size]="16" />
        </button>
      }
    </div>
  `,
})
export class SearchBarComponent {
  readonly value = model('');
  readonly placeholder = input('Search…');
  readonly enter = output<string>();
  private readonly box = viewChild<ElementRef<HTMLInputElement>>('box');
  focus(): void { this.box()?.nativeElement.focus(); }
}
