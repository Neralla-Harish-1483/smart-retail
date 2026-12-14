import { DOCUMENT, Injectable, effect, inject, signal } from '@angular/core';
import { Lang } from '../../models';
import { DICTIONARY } from './dictionary';

const KEY = 'smart-retail.lang';

@Injectable({ providedIn: 'root' })
export class I18nService {
  private readonly doc = inject(DOCUMENT);
  readonly lang = signal<Lang>((localStorage.getItem(KEY) as Lang) === 'te' ? 'te' : 'en');

  constructor() {
    effect(() => {
      const l = this.lang();
      localStorage.setItem(KEY, l);
      this.doc.documentElement.lang = l;
    });
  }

  set(lang: Lang): void { this.lang.set(lang); }
  toggle(): void { this.lang.update(l => (l === 'en' ? 'te' : 'en')); }

  /** Translate a key; reads the lang signal so templates/computeds react to changes. */
  t(key: string, params?: Record<string, string | number>): string {
    const entry = DICTIONARY[key];
    let text = entry ? entry[this.lang() === 'te' ? 1 : 0] : key;
    if (params) {
      for (const [k, v] of Object.entries(params)) text = text.replaceAll(`{${k}}`, String(v));
    }
    return text;
  }

  /** Pick the Telugu variant of a name when available. */
  name(obj: { name: string; nameTe?: string } | null | undefined): string {
    if (!obj) return '';
    return this.lang() === 'te' && obj.nameTe ? obj.nameTe : obj.name;
  }

  locale(): string { return this.lang() === 'te' ? 'te-IN' : 'en-IN'; }
}
