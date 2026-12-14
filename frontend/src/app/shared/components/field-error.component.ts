import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { I18nService } from '../../core/i18n/i18n.service';

/** Shows the first validation error of a control once it is touched. */
@Component({
  selector: 'app-field-error',
  changeDetection: ChangeDetectionStrategy.Eager,
  template: `
    @if (message(); as m) { <p class="field-error" role="alert">{{ m }}</p> }
  `,
})
export class FieldErrorComponent {
  private readonly i18n = inject(I18nService);
  readonly control = input<AbstractControl | null>(null);

  message(): string | null {
    const c = this.control();
    if (!c || !c.errors || !(c.touched || c.dirty)) return null;
    const e = c.errors;
    if (e['required']) return this.i18n.t('val.required');
    if (e['pattern'] && e['pattern'].requiredPattern?.includes('6-9')) return this.i18n.t('val.mobile');
    if (e['email']) return this.i18n.t('val.email');
    if (e['min']) return this.i18n.t('val.min', { n: e['min'].min });
    if (e['max']) return this.i18n.t('val.max', { n: e['max'].max });
    if (e['minlength']) return this.i18n.t('val.minlength', { n: e['minlength'].requiredLength });
    if (e['skuTaken']) return this.i18n.t('val.skuTaken');
    if (e['pattern']) return this.i18n.t('val.mobile');
    return this.i18n.t('val.required');
  }
}
