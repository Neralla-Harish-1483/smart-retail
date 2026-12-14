import { Injectable } from '@angular/core';
import QRCode from 'qrcode';

@Injectable({ providedIn: 'root' })
export class QRService {
  /** Public storefront URL encoded in the shop's QR code. */
  shopUrl(shopId: string): string {
    return `${location.origin}/shop/${encodeURIComponent(shopId)}`;
  }

  toDataUrl(text: string, size = 512): Promise<string> {
    return QRCode.toDataURL(text, {
      width: size,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: { dark: '#054f31', light: '#ffffff' },
    });
  }

  download(dataUrl: string, filename: string): void {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    a.click();
  }
}
