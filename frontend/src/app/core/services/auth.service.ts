import { Injectable, computed, signal } from '@angular/core';
import { Observable, delay, of, throwError } from 'rxjs';
import { OwnerUser } from '../../models';
import { DEMO_OWNERS } from '../data/seed';

const SESSION_KEY = 'smart-retail.session';

/**
 * Mock owner authentication. Replace `login` with POST /auth/login
 * returning a JWT; the interceptor already forwards `token`.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly session = signal<{ user: OwnerUser; token: string } | null>(this.restore());

  readonly user = computed(() => this.session()?.user ?? null);
  readonly token = computed(() => this.session()?.token ?? null);
  readonly isOwner = computed(() => this.user()?.role === 'owner');
  readonly shopId = computed(() => this.user()?.shopId ?? '');

  login(email: string, password: string): Observable<OwnerUser> {
    const match = DEMO_OWNERS.find(o => o.email === email.trim().toLowerCase() && o.password === password);
    if (!match) return throwError(() => new Error('INVALID_CREDENTIALS')).pipe(delay(500));
    const user: OwnerUser = { email: match.email, name: match.name, shopId: match.shopId, role: 'owner' };
    const s = { user, token: `demo-token-${Date.now()}` };
    this.session.set(s);
    localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    return of(user).pipe(delay(500));
  }

  logout(): void {
    this.session.set(null);
    localStorage.removeItem(SESSION_KEY);
  }

  private restore() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }
}
