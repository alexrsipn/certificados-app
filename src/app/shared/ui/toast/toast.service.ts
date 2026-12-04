import { DestroyRef, Injectable, inject, signal } from '@angular/core';

export type ToastKind = 'success' | 'error';

export interface Toast {
  readonly id: number;
  readonly kind: ToastKind;
  readonly message: string;
}

export interface ToastOptions {
  /** Milisegundos antes de ocultarse; `0` lo deja visible hasta que se cierre. */
  readonly duration?: number;
}

/** Duración del aviso de éxito (P05: 4 s). Los errores se quedan hasta que se cierren. */
export const TOAST_DURATION = 4000;

/** Avisos breves. Los pinta `ToastHost`, montado una vez en `app.html`. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly items = signal<readonly Toast[]>([]);
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  private nextId = 0;

  readonly toasts = this.items.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach((timer) => clearTimeout(timer)));
  }

  success(message: string, options?: ToastOptions): number {
    return this.show('success', message, options);
  }

  error(message: string, options?: ToastOptions): number {
    return this.show('error', message, options);
  }

  dismiss(id: number): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    this.items.update((toasts) => toasts.filter((toast) => toast.id !== id));
  }

  private show(kind: ToastKind, message: string, options: ToastOptions = {}): number {
    const id = ++this.nextId;
    const duration = options.duration ?? (kind === 'error' ? 0 : TOAST_DURATION);
    this.items.update((toasts) => [...toasts, { id, kind, message }]);
    if (duration > 0)
      this.timers.set(
        id,
        setTimeout(() => this.dismiss(id), duration),
      );
    return id;
  }
}
