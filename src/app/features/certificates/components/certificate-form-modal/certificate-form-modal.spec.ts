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
  return { element, create, created, fill, submit };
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

  it('sends a normalized draft and reports the new certificate', async () => {
    const { create, created, fill, submit } = await render();

    fill();
    await submit();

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
    const { element, created, fill, submit } = await render(create);

    fill();
    await submit();

    const alert = element.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain('No se pudo guardar.');
    expect(alert.textContent).toContain('RPT desconocido');
    expect(created).not.toHaveBeenCalled();
  });
});
