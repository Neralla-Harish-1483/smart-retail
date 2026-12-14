import { Injectable, computed, signal } from '@angular/core';
import { Observable, delay, of } from 'rxjs';
import { DB_VERSION, Db, createSeedDb } from '../data/seed';

const STORAGE_KEY = 'smart-retail.db';

/**
 * In-browser mock database persisted to localStorage.
 *
 * Every domain service reads and writes through here, so swapping to the
 * FastAPI backend means replacing service method bodies with HttpClient
 * calls – components do not change.
 */
@Injectable({ providedIn: 'root' })
export class MockDbService {
  private readonly state = signal<Db>(this.load());
  readonly db = this.state.asReadonly();

  readonly shops = computed(() => this.state().shops);

  constructor() {
    // Keep tabs in sync: an order placed in the customer tab appears in the owner tab.
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', e => {
        if (e.key === STORAGE_KEY && e.newValue) {
          try { this.state.set(JSON.parse(e.newValue)); } catch { /* ignore */ }
        }
      });
    }
  }

  update(mutator: (draft: Db) => void): void {
    const next: Db = structuredClone(this.state());
    mutator(next);
    this.state.set(next);
    this.persist(next);
  }

  reset(): void {
    const fresh = createSeedDb();
    this.state.set(fresh);
    this.persist(fresh);
  }

  /** Simulates network latency so loading states are visible in the demo. */
  respond<T>(value: T, ms = 250): Observable<T> {
    return of(value).pipe(delay(ms));
  }

  private load(): Db {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Db;
        if (parsed.version === DB_VERSION) return parsed;
      }
    } catch { /* corrupted storage – reseed */ }
    const seed = createSeedDb();
    this.persist(seed);
    return seed;
  }

  private persist(db: Db): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch (err) {
      console.warn('Could not persist demo data', err);
    }
  }
}
