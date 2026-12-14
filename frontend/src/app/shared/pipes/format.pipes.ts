import { Pipe, PipeTransform, inject } from '@angular/core';
import { I18nService } from '../../core/i18n/i18n.service';

/** ₹1,23,456.50 – Indian grouping, paise only when present. */
@Pipe({ name: 'inr' })
export class InrPipe implements PipeTransform {
  transform(value: number | null | undefined, alwaysDecimals = false): string {
    const v = value ?? 0;
    const hasPaise = Math.round(v * 100) % 100 !== 0;
    return '₹' + v.toLocaleString('en-IN', {
      minimumFractionDigits: hasPaise || alwaysDecimals ? 2 : 0,
      maximumFractionDigits: 2,
    });
  }
}

/** Localised date/time. format: 'date' | 'time' | 'datetime' | 'relative' */
@Pipe({ name: 'when', pure: false })
export class WhenPipe implements PipeTransform {
  private readonly i18n = inject(I18nService);
  transform(iso: string | null | undefined, format: 'date' | 'time' | 'datetime' | 'relative' = 'datetime'): string {
    if (!iso) return '';
    const d = new Date(iso);
    const loc = this.i18n.locale();
    if (format === 'relative') {
      const diff = (Date.now() - d.getTime()) / 1000;
      const rtf = new Intl.RelativeTimeFormat(loc, { numeric: 'auto' });
      if (diff < 60) return rtf.format(0, 'second');
      if (diff < 3600) return rtf.format(-Math.floor(diff / 60), 'minute');
      if (diff < 86400) return rtf.format(-Math.floor(diff / 3600), 'hour');
      if (diff < 86400 * 7) return rtf.format(-Math.floor(diff / 86400), 'day');
      format = 'date';
    }
    const opts: Intl.DateTimeFormatOptions =
      format === 'date' ? { day: 'numeric', month: 'short', year: 'numeric' }
      : format === 'time' ? { hour: 'numeric', minute: '2-digit' }
      : { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' };
    return d.toLocaleString(loc, opts);
  }
}
