import { Component, inject, input, model } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { ToastService } from '../../core/services/ui.service';
import { I18nService } from '../../core/i18n/i18n.service';
import { ProductImageComponent } from './product-image.component';

/**
 * Picks an image and stores a downscaled JPEG data URL (keeps localStorage small).
 * With the backend this becomes a multipart upload returning a URL.
 */
@Component({
  selector: 'app-image-picker',
  imports: [LucideAngularModule, ProductImageComponent],
  template: `
    <div class="flex items-center gap-4">
      <app-product-image class="h-24 w-24 shrink-0 rounded-2xl border border-slate-200"
                         [src]="value()" [emoji]="fallbackEmoji()" [seed]="fallbackEmoji()" emojiSize="2.5rem" />
      <div class="flex flex-col gap-2">
        <label class="btn-outline btn-sm cursor-pointer">
          <lucide-icon name="upload" [size]="14" /> {{ uploadLabel() }}
          <input type="file" accept="image/*" class="sr-only" (change)="pick($event)" />
        </label>
        @if (value()) {
          <button type="button" class="btn-ghost btn-sm text-red-600!" (click)="value.set(undefined)">
            <lucide-icon name="trash-2" [size]="14" /> {{ removeLabel() }}
          </button>
        }
        <p class="text-xs text-slate-400">PNG / JPG · max 5 MB</p>
      </div>
    </div>
  `,
})
export class ImagePickerComponent {
  private readonly toast = inject(ToastService);
  private readonly i18n = inject(I18nService);
  readonly value = model<string | undefined>(undefined);
  readonly fallbackEmoji = input('📦');
  readonly uploadLabel = input('Upload');
  readonly removeLabel = input('Remove');
  readonly maxSize = input(480);

  pick(e: Event): void {
    const el = e.target as HTMLInputElement;
    const file = el.files?.[0];
    el.value = '';
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      this.toast.error(this.i18n.t('pm.imageTooLarge'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, this.maxSize() / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
        this.value.set(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }
}
