import { Component, inject, input } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { I18nService } from '../../core/i18n/i18n.service';

@Component({
  selector: 'app-lang-toggle',
  imports: [LucideAngularModule],
  template: `
    <div class="inline-flex items-center rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-semibold" role="group" aria-label="Language">
      @if (!compact()) { <lucide-icon name="globe" [size]="15" class="ml-2 mr-1 text-slate-400" /> }
      <button type="button" class="rounded-lg px-2.5 py-1.5 transition" [attr.aria-pressed]="i18n.lang() === 'en'"
              [class]="i18n.lang() === 'en' ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'"
              (click)="i18n.set('en')">EN</button>
      <button type="button" class="rounded-lg px-2.5 py-1.5 transition" [attr.aria-pressed]="i18n.lang() === 'te'"
              [class]="i18n.lang() === 'te' ? 'bg-primary-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'"
              (click)="i18n.set('te')">తెలుగు</button>
    </div>
  `,
})
export class LangToggleComponent {
  readonly i18n = inject(I18nService);
  readonly compact = input(false);
}
