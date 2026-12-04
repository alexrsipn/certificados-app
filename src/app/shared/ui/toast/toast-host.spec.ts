import { TestBed } from '@angular/core/testing';
import { ToastHost } from './toast-host';
import { ToastService } from './toast.service';

async function render() {
  const fixture = TestBed.createComponent(ToastHost);
  const service = TestBed.inject(ToastService);
  await fixture.whenStable();
  return { fixture, service, element: fixture.nativeElement as HTMLElement };
}

describe('ToastHost', () => {
  it('renders success as status and errors as alert', async () => {
    const { fixture, service, element } = await render();

    service.success('Usuario creado.', { duration: 0 });
    service.error('No pudimos guardar.', { duration: 0 });
    await fixture.whenStable();

    expect(element.querySelector('[role="status"]')?.textContent).toContain('Usuario creado.');
    expect(element.querySelector('[role="alert"]')?.textContent).toContain('No pudimos guardar.');
    expect(element.querySelector('[role="alert"]')?.classList).toContain('border-danger');
  });

  it('closes a toast with its button', async () => {
    const { fixture, service, element } = await render();
    service.success('Usuario creado.', { duration: 0 });
    await fixture.whenStable();

    element.querySelector<HTMLButtonElement>('[aria-label="Cerrar notificación"]')!.click();
    await fixture.whenStable();

    expect(service.toasts()).toHaveLength(0);
    expect(element.querySelector('[role="status"]')).toBeNull();
  });
});
