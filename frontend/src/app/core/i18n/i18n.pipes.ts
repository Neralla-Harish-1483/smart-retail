import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from './i18n.service';

/** {{ 'cart.title' | t }}  ·  {{ 'common.off' | t: { n: 10 } }} */
@Pipe({ name: 't', pure: false })
export class TranslatePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);
  transform(key: string, params?: Record<string, string | number>): string {
    return this.i18n.t(key, params);
  }
}

/** {{ product | localName }} – Telugu name when Telugu is selected. */
@Pipe({ name: 'localName', pure: false })
export class LocalNamePipe implements PipeTransform {
  private readonly i18n = inject(I18nService);
  transform(obj: { name: string; nameTe?: string } | null | undefined): string {
    return this.i18n.name(obj);
  }
}
