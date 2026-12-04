import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Modal } from './modal';

@Component({
  imports: [Modal],
  template: `
    <button type="button" id="opener" (click)="open.set(true)">Abrir</button>
    @if (open()) {
      <app-modal
        title="Nuevo usuario"
        subtitle="Captura los datos."
        [dismissible]="dismissible()"
        (closed)="closeCount = closeCount + 1; open.set(false)"
      >
        <input id="name" />
        @if (autofocusEmail()) {
          <input id="email" data-autofocus />
        }
        <button modalFooter type="button" id="save">Guardar</button>
      </app-modal>
    }
  `,
})
class Host {
  readonly open = signal(false);
  readonly dismissible = signal(true);
  readonly autofocusEmail = signal(false);
  closeCount = 0;
}

async function render(setup: (host: Host) => void = () => undefined) {
  const fixture = TestBed.createComponent(Host);
  const element = fixture.nativeElement as HTMLElement;
  await fixture.whenStable();
  setup(fixture.componentInstance);
  const opener = element.querySelector<HTMLButtonElement>('#opener')!;
  opener.focus();
  opener.click();
  await fixture.whenStable();
  const byId = (id: string) => element.querySelector<HTMLElement>('#' + id);
  const dialog = element.querySelector<HTMLElement>('[role="dialog"]')!;
  const backdrop = dialog.parentElement!;
  const key = async (key: string, shiftKey = false) => {
    (document.activeElement as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
  };
  return { fixture, element, dialog, backdrop, byId, key, opener };
}

describe('Modal', () => {
  afterEach(() => {
    document.documentElement.style.overflow = '';
  });

  it('is an accessible dialog labelled by its title', async () => {
    const { dialog } = await render();

    expect(dialog.getAttribute('aria-modal')).toBe('true');
    const titleId = dialog.getAttribute('aria-labelledby')!;
    expect(document.getElementById(titleId)?.textContent?.trim()).toBe('Nuevo usuario');
    expect(dialog.classList).toContain('max-w-[520px]');
    expect(dialog.classList).toContain('rounded-xl');
  });

  it('focuses the first field of the body', async () => {
    const { byId } = await render();

    expect(document.activeElement).toBe(byId('name'));
  });

  it('prefers the element marked with data-autofocus', async () => {
    const { byId } = await render((host) => host.autofocusEmail.set(true));

    expect(document.activeElement).toBe(byId('email'));
  });

  it('keeps Tab and Shift+Tab inside the dialog', async () => {
    const { byId, key, dialog } = await render();

    byId('save')!.focus();
    await key('Tab');
    expect(document.activeElement).toBe(dialog.querySelector('[aria-label="Cerrar"]'));

    await key('Tab', true);
    expect(document.activeElement).toBe(byId('save'));
  });

  it('closes with Escape and gives the focus back to the opener', async () => {
    const { fixture, key, opener, element } = await render();

    await key('Escape');

    expect(fixture.componentInstance.closeCount).toBe(1);
    expect(element.querySelector('app-modal')).toBeNull();
    expect(document.activeElement).toBe(opener);
  });

  it('closes with the X button', async () => {
    const { fixture, dialog } = await render();

    dialog.querySelector<HTMLButtonElement>('[aria-label="Cerrar"]')!.click();

    expect(fixture.componentInstance.closeCount).toBe(1);
  });

  it('closes with a click on the backdrop but not when dragging from inside', async () => {
    const { fixture, byId, backdrop } = await render();

    byId('name')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(fixture.componentInstance.closeCount).toBe(0);

    backdrop.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(fixture.componentInstance.closeCount).toBe(1);
  });

  it('ignores every close request when it is not dismissible', async () => {
    const { fixture, key, backdrop, dialog } = await render((host) => host.dismissible.set(false));

    await key('Escape');
    backdrop.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    backdrop.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    expect(fixture.componentInstance.closeCount).toBe(0);
    expect(dialog.querySelector('[aria-label="Cerrar"]')).toBeNull();
  });

  it('locks the page scroll while open', async () => {
    document.documentElement.style.overflow = 'auto';
    const { key } = await render();
    expect(document.documentElement.style.overflow).toBe('hidden');

    await key('Escape');

    expect(document.documentElement.style.overflow).toBe('auto');
  });
});
