import { Component, computed, input } from '@angular/core';

const TINTS = [
  'from-primary-50 to-primary-100', 'from-accent-50 to-accent-100', 'from-sky-50 to-sky-100',
  'from-pink-50 to-rose-100', 'from-amber-50 to-yellow-100', 'from-violet-50 to-purple-100',
];

/** Product photo, or a tinted emoji tile when no photo is uploaded. */
@Component({
  selector: 'app-product-image',
  template: `
    @if (src()) {
      <img [src]="src()" [alt]="alt()" class="h-full w-full object-cover" loading="lazy" />
    } @else {
      <div class="flex h-full w-full items-center justify-center bg-gradient-to-br {{ tint() }}">
        <span [style.font-size]="emojiSize()" class="leading-none drop-shadow-sm select-none" aria-hidden="true">{{ emoji() }}</span>
      </div>
    }
  `,
  host: { class: 'block overflow-hidden' },
})
export class ProductImageComponent {
  readonly src = input<string | undefined>();
  readonly emoji = input('📦');
  readonly alt = input('');
  readonly seed = input('');
  readonly emojiSize = input('3rem');
  readonly tint = computed(() => {
    let h = 0;
    for (const c of this.seed()) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return TINTS[h % TINTS.length];
  });
}
