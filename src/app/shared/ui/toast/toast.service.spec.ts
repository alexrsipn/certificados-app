import { TestBed } from '@angular/core/testing';
import { TOAST_DURATION, ToastService } from './toast.service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    vi.useFakeTimers();
    service = TestBed.inject(ToastService);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('adds toasts in order with their kind', () => {
    service.success('Usuario creado.');
    service.error('No pudimos guardar.');

    expect(service.toasts().map(({ kind, message }) => ({ kind, message }))).toEqual([
      { kind: 'success', message: 'Usuario creado.' },
      { kind: 'error', message: 'No pudimos guardar.' },
    ]);
  });

  it('hides a toast after 4 seconds', () => {
    service.success('Usuario creado.');

    vi.advanceTimersByTime(TOAST_DURATION - 1);
    expect(service.toasts()).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(service.toasts()).toHaveLength(0);
  });

  it('keeps errors visible until they are dismissed', () => {
    service.error('No pudimos guardar.');

    vi.advanceTimersByTime(60_000);

    expect(service.toasts()).toHaveLength(1);
  });

  it('honors a custom duration and 0 keeps it visible', () => {
    service.error('Error persistente.', { duration: 0 });
    service.success('Rápido.', { duration: 1000 });

    vi.advanceTimersByTime(10_000);

    expect(service.toasts().map((toast) => toast.message)).toEqual(['Error persistente.']);
  });

  it('dismisses a toast and cancels its timer', () => {
    const id = service.success('Usuario creado.');
    const other = service.success('Otro aviso.');

    service.dismiss(id);
    expect(service.toasts().map((toast) => toast.id)).toEqual([other]);

    vi.advanceTimersByTime(TOAST_DURATION);
    expect(service.toasts()).toHaveLength(0);
  });
});
