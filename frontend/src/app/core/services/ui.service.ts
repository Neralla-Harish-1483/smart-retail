import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info' | 'warning';
export interface Toast { id: number; kind: ToastKind; message: string; }

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private next = 1;

  show(message: string, kind: ToastKind = 'info', ms = 3200): void {
    const id = this.next++;
    this.toasts.update(t => [...t, { id, kind, message }]);
    setTimeout(() => this.dismiss(id), ms);
  }
  success(m: string) { this.show(m, 'success'); }
  error(m: string) { this.show(m, 'error', 4500); }
  info(m: string) { this.show(m, 'info'); }
  warning(m: string) { this.show(m, 'warning'); }

  dismiss(id: number): void {
    this.toasts.update(t => t.filter(x => x.id !== id));
  }
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  danger?: boolean;
}

@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly current = signal<(ConfirmOptions & { resolve: (v: boolean) => void }) | null>(null);

  ask(options: ConfirmOptions): Promise<boolean> {
    return new Promise(resolve => this.current.set({ ...options, resolve }));
  }

  close(result: boolean): void {
    this.current()?.resolve(result);
    this.current.set(null);
  }
}
