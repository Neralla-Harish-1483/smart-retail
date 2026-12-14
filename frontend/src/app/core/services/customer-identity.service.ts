import { Injectable, signal } from '@angular/core';

const KEY = 'smart-retail.me';

interface Me { name: string; mobile: string; mobiles: string[]; }

/**
 * Remembers the customer's details on this device so checkout is prefilled
 * and "My Orders" can show orders placed from this phone (no customer login).
 */
@Injectable({ providedIn: 'root' })
export class CustomerIdentityService {
  readonly me = signal<Me>(this.restore());

  remember(name: string, mobile: string): void {
    this.me.update(m => ({ name, mobile, mobiles: [...new Set([mobile, ...m.mobiles])].slice(0, 5) }));
    localStorage.setItem(KEY, JSON.stringify(this.me()));
  }

  addMobile(mobile: string): void {
    this.me.update(m => ({ ...m, mobiles: [...new Set([mobile, ...m.mobiles])].slice(0, 5) }));
    localStorage.setItem(KEY, JSON.stringify(this.me()));
  }

  private restore(): Me {
    try {
      return { name: '', mobile: '', mobiles: [], ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
    } catch {
      return { name: '', mobile: '', mobiles: [] };
    }
  }
}
