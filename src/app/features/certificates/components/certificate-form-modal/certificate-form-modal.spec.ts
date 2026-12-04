import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { AppError } from '../../../../shared/models/app-error';
import { CertificatesRepository } from '../../data/certificates.repository';
import { CertificateFormModal } from './certificate-form-modal';

async function render(create = vi.fn(() => of({ id: 'CERT-000131' }))) {
  TestBed.configureTestingModule({
    providers: [{ provide: CertificatesRepository, useValue: { create } }],
  });
  const fixture = TestBed.createComponent(CertificateFormModal);
  const created = vi.fn();
  fixture.componentInstance.created.subscribe(created);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;

  const set = (name: string, value: string) => {
    const field = element.querySelector<HTMLInputElement>(`#certificate-${name}`)!;
    field.value = value;
    field.dispatchEvent(new Event(field.tagName === 'SELECT' ? 'change' : 'input'));
  };
  const fill = (overrides: Record<string, string> = {}) => {
    const values = {
      promotion: ' ARA ',
      subpromotion: 'Los Olivos',
      type: 'Retail',
      expiresAt: '2099-01-31',
      totalAmount: '1500.50',
      totalFolios: '10',
      description: 'Campaña',
      rpts: 'Centro, centro, Norte,',
      ...overrides,
    };
    Object.entries(values).forEach(([name, value]) => set(name, value));
  };
  const submit = async () => {
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  };
  const confirm = async (detail = 1) => {
    element
      .querySelector('[data-confirm]')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true, detail }));
    await fixture.whenStable();
  };
  return { fixture, element, create, created, fill, submit, confirm };
}

describe('CertificateFormModal (P02)', () => {
  it('does not save an empty form and marks the fields (T-CER-05)', async () => {
    const { element, create, submit } = await render();

    await submit();

    expect(create).not.toHaveBeenCalled();
    expect(element.querySelectorAll('[aria-invalid="true"]')).toHaveLength(8);
  });

  it.each([
    ['expiresAt', '2020-01-01'],
    ['totalAmount', '0'],
    ['totalAmount', '1.005'],
    ['totalFolios', '2.5'],
    ['rpts', ' , '],
  ])('rejects %s = "%s" (T-CER-06, T-CER-07)', async (name, value) => {
    const { element, create, fill, submit } = await render();

    fill({ [name]: value });
    await submit();

    expect(create).not.toHaveBeenCalled();
    expect(element.querySelector(`#certificate-${name}-error`)).not.toBeNull();
  });

  it('keeps "Revisar" disabled until the required fields are valid', async () => {
    const { fixture, element, fill } = await render();
    const review = () => element.querySelector<HTMLButtonElement>('button[type="submit"]')!;
    expect(review().disabled).toBe(true);

    fill();
    await fixture.whenStable();

    expect(review().disabled).toBe(false);
  });

  it('asks for a numeric keyboard in amount and folios', async () => {
    const { element } = await render();

    expect(element.querySelector('#certificate-totalAmount')!.getAttribute('inputmode')).toBe(
      'decimal',
    );
    expect(element.querySelector('#certificate-totalFolios')!.getAttribute('inputmode')).toBe(
      'numeric',
    );
  });

  it('shows a summary before saving and ignores a double click', async () => {
    const { element, create, fill, submit, confirm } = await render();

    fill({ totalAmount: '1500000' });
    await submit();
    await confirm(2);

    expect(element.querySelector('[data-review]')?.textContent).toContain('1,500,000.00');
    expect(create).not.toHaveBeenCalled();
  });

  it('keeps the focus inside the modal when changing steps', async () => {
    const { fixture, element, fill, submit } = await render();
    document.body.appendChild(element);

    fill();
    await submit();
    expect(document.activeElement).toBe(element.querySelector('[data-review]'));

    Array.from(element.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Regresar')!
      .click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(element.querySelector('#certificate-promotion'));
    element.remove();
  });

  it('keeps the captured data when going back from the summary', async () => {
    const { fixture, element, fill, submit } = await render();

    fill();
    await submit();
    Array.from(element.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Regresar')!
      .click();
    await fixture.whenStable();

    expect(element.querySelector('[data-review]')).toBeNull();
    expect(element.querySelector<HTMLInputElement>('#certificate-promotion')!.value).toBe(' ARA ');
  });

  it('sends a normalized draft and reports the new certificate', async () => {
    const { create, created, fill, submit, confirm } = await render();

    fill();
    await submit();
    await confirm();

    expect(create).toHaveBeenCalledWith({
      promotion: 'ARA',
      subpromotion: 'Los Olivos',
      type: 'Retail',
      expiresAt: '2099-01-31',
      totalAmount: 1500.5,
      totalFolios: 10,
      description: 'Campaña',
      authorizedRpts: ['Centro', 'Norte'],
      validateAddress: true,
    });
    expect(created).toHaveBeenCalledWith({ id: 'CERT-000131' });
  });

  it('shows the server error inside the modal', async () => {
    const create = vi.fn(() =>
      throwError(() => new AppError('No se pudo guardar.', { details: ['RPT desconocido'] })),
    );
    const { element, created, fill, submit, confirm } = await render(create);

    fill();
    await submit();
    await confirm();

    const alert = element.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain('No se pudo guardar.');
    expect(alert.textContent).toContain('RPT desconocido');
    expect(document.activeElement).toBe(alert);
    expect(created).not.toHaveBeenCalled();
  });
});
