import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ConfirmDialog } from './confirm-dialog';

@Component({
  imports: [ConfirmDialog],
  template: `
    <app-confirm-dialog
      title="Marcar folios"
      confirmLabel="Marcar como caducados"
      [busy]="busy()"
      (confirmed)="confirmed = confirmed + 1"
      (cancelled)="cancelled = cancelled + 1"
    >
      ¿Marcar 3 folios como Caducado? Esta acción no se puede deshacer.
    </app-confirm-dialog>
  `,
})
class Host {
  readonly busy = signal(false);
  confirmed = 0;
  cancelled = 0;
}

async function render() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const buttons = () => Array.from(element.querySelectorAll<HTMLButtonElement>('button'));
  const byText = (text: string) => buttons().find((b) => b.textContent?.trim() === text)!;
  return { fixture, element, byText };
}

describe('ConfirmDialog', () => {
  afterEach(() => {
    document.documentElement.style.overflow = '';
  });

  it('shows the message as an alert dialog and focuses Cancelar', async () => {
    const { element, byText } = await render();

    expect(element.querySelector('[role="alertdialog"]')?.textContent).toContain(
      '¿Marcar 3 folios como Caducado? Esta acción no se puede deshacer.',
    );
    expect(document.activeElement).toBe(byText('Cancelar'));
    expect(byText('Marcar como caducados').classList).toContain('bg-danger');
  });

  it('emits confirmed and cancelled', async () => {
    const { fixture, byText } = await render();

    byText('Marcar como caducados').click();
    byText('Cancelar').click();

    expect(fixture.componentInstance.confirmed).toBe(1);
    expect(fixture.componentInstance.cancelled).toBe(1);
  });

  it('does not cancel with Escape (FE-14)', async () => {
    const { fixture } = await render();

    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );

    expect(fixture.componentInstance.cancelled).toBe(0);
  });

  it('blocks every action while busy', async () => {
    const { fixture, element, byText } = await render();
    fixture.componentInstance.busy.set(true);
    await fixture.whenStable();

    expect(byText('Cancelar').disabled).toBe(true);
    expect(byText('Marcar como caducados').disabled).toBe(true);
    expect(byText('Marcar como caducados').getAttribute('aria-busy')).toBe('true');
    expect(element.querySelector('[aria-label="Cerrar"]')).toBeNull();

    element
      .querySelector('[role="alertdialog"]')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    expect(fixture.componentInstance.cancelled).toBe(0);
  });
});
