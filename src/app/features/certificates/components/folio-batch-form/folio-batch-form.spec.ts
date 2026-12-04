import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Certificate } from '../../data/certificate.model';
import { FolioBatchRequest, emptyFolioCounts } from '../../data/folio.model';
import { FolioBatchForm } from './folio-batch-form';

registerLocaleData(localeEsMx);

const CERTIFICATE: Certificate = {
  id: 'CERT-000200',
  promotion: 'Promo',
  subpromotion: 'Sub',
  description: '',
  type: 'Retail',
  expiresAt: '2099-12-31',
  validateAddress: false,
  totalAmount: 500_000,
  authorizedRpts: ['Centro'],
  totalFolios: 1200,
  availableFolios: 1200,
  usedAmount: 0,
  folioCounts: emptyFolioCounts(),
  createdAt: '2026-12-01T10:00:00-06:00',
  createdBy: 'Ana',
  status: 'Activo',
};

async function render(certificate: Certificate = CERTIFICATE) {
  TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'es-MX' }] });
  const fixture = TestBed.createComponent(FolioBatchForm);
  fixture.componentRef.setInput('certificate', certificate);
  const emitted: FolioBatchRequest[] = [];
  fixture.componentInstance.submitted.subscribe((request) => emitted.push(request));
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;

  async function type(label: string, value: string) {
    const input = Array.from(element.querySelectorAll('label'))
      .find((node) => node.textContent?.includes(label))!
      .parentElement!.querySelector('input')!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }
  const button = () => element.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const text = () => element.textContent!.replace(/\s+/g, ' ');
  return { fixture, element, emitted, type, button, text };
}

describe('FolioBatchForm', () => {
  it('keeps "Revisar" disabled until the batch is valid', async () => {
    const { type, button } = await render();
    expect(button().disabled).toBe(true);

    await type('Volumen', '100');
    await type('Monto por folio', '250');

    expect(button().disabled).toBe(false);
  });

  it('shows the live batch total', async () => {
    const { element, type } = await render();
    await type('Volumen', '3');
    await type('Monto por folio', '10.5');

    expect(element.querySelector('[data-batch-total]')?.textContent?.trim()).toBe('$31.50');
  });

  it('rejects more folios than available under the field (T-FOL-02)', async () => {
    const { type, text, button } = await render({ ...CERTIFICATE, availableFolios: 5 });
    await type('Volumen', '6');

    expect(text()).toContain('Solo quedan 5 folios disponibles.');
    // La ayuda "5 folios disponibles" se oculta para no repetir el dato (F9).
    expect(text().match(/5 folios disponibles/g)).toHaveLength(1);
    expect(button().disabled).toBe(true);
  });

  it('suggests the max amount and rejects going over the balance (T-FOL-03, T-FOL-04)', async () => {
    const { element, type, text, button } = await render();
    await type('Volumen', '1200');
    expect(element.querySelector('[data-amount-hint]')?.textContent).toContain('$416.66');

    await type('Monto por folio', '416.67');
    expect(text()).toContain('El monto total del lote supera el saldo disponible del certificado.');
    expect(button().disabled).toBe(true);
  });

  it('does not suggest a max amount for a quantity above the available folios', async () => {
    const { element, type } = await render({ ...CERTIFICATE, availableFolios: 16 });
    await type('Volumen', '20');

    expect(element.querySelector('[data-amount-hint]')?.textContent).toContain(
      'Saldo del certificado: $500,000.00',
    );
  });

  it('shows a review before processing and emits only on "Procesar" (F1)', async () => {
    const { fixture, element, emitted, type, text } = await render();
    await type('Volumen', '800');
    await type('Monto por folio', '250');
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(emitted).toEqual([]);
    expect(element.querySelector('[data-review]')).not.toBeNull();
    expect(document.activeElement).toBe(element.querySelector('[data-review]'));
    expect(text()).toContain('no se pueden eliminar');
    expect(element.querySelector('[data-review-total]')?.textContent).toContain('$200,000.00');
    expect(text()).toContain('Saldo después del lote$300,000.00');

    // Un doble clic que llega desde "Revisar" no procesa.
    const process = element.querySelector<HTMLButtonElement>('[data-process]')!;
    process.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 2 }));
    expect(emitted).toEqual([]);
    process.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    expect(emitted).toEqual([{ quantity: 800, amountPerFolio: 250 }]);
  });

  it('warns in the review when the batch leaves balance without folios (F4)', async () => {
    const { fixture, element, type } = await render({
      ...CERTIFICATE,
      totalAmount: 30_000,
      totalFolios: 30,
      availableFolios: 30,
    });
    await type('Volumen', '30');
    await type('Monto por folio', '100');
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();

    expect(element.querySelector('[data-stranded]')?.textContent?.replace(/\s+/g, ' ')).toContain(
      'Este lote usa todos los folios: quedarán $27,000.00 de saldo sin folios para emitirlo.',
    );
  });

  it('goes back to the captured values', async () => {
    const { fixture, element, type, text } = await render();
    await type('Volumen', '2');
    await type('Monto por folio', '100');
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    Array.from(element.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Volver')!
      .click();
    await fixture.whenStable();

    const inputs = element.querySelectorAll<HTMLInputElement>('input');
    expect([inputs[0].value, inputs[1].value]).toEqual(['2', '100']);
    expect(text()).not.toContain('no se pueden eliminar');
  });

  it('exposes the steps for a modal footer when actions are external', async () => {
    const { fixture, element, type } = await render();
    fixture.componentRef.setInput('actions', 'external');
    await fixture.whenStable();
    expect(element.querySelector('button')).toBeNull();

    const form = fixture.componentInstance;
    expect(form.canContinue()).toBe(false);
    await type('Volumen', '2');
    await type('Monto por folio', '100');
    expect(form.canContinue()).toBe(true);
    form.continue();
    expect(form.step()).toBe('review');
    form.back();
    expect(form.step()).toBe('capture');
  });

  it('replaces the form with the reason when the certificate cannot issue (T-FOL-05)', async () => {
    const { element, text } = await render({ ...CERTIFICATE, status: 'Inactivo' });

    expect(element.querySelector('form')).toBeNull();
    expect(text()).toContain('Solo se pueden emitir folios para certificados activos.');
  });

  it('shows the server error', async () => {
    const { fixture, element } = await render();
    fixture.componentRef.setInput('serverError', 'El certificado cambió.');
    await fixture.whenStable();

    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'El certificado cambió.',
    );
  });
});
