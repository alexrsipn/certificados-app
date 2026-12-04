import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { SessionUser } from '../../../../core/auth/auth.model';
import { SessionStore } from '../../../../core/auth/session.store';
import { ADMIN_USER, BASIC_USER } from '../../../../core/auth/testing';
import { CertificatesRepository } from '../../data/certificates.repository';
import { LocalCertificatesRepository } from '../../data/local/local-certificates.repository';
import { CertificateDetail } from './certificate-detail';

registerLocaleData(localeEsMx);

async function render(id: string, user: SessionUser = ADMIN_USER) {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'certificados/:id', component: CertificateDetail }]),
      { provide: LOCALE_ID, useValue: 'es-MX' },
      { provide: CertificatesRepository, useClass: LocalCertificatesRepository },
    ],
  });
  TestBed.inject(SessionStore).set(user);
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(`/certificados/${id}`);
  await harness.fixture.whenStable();
  const element = harness.routeNativeElement as HTMLElement;
  const action = () => element.querySelector('[data-folio-action]');
  return { element, action };
}

describe('CertificateDetail (P03)', () => {
  it('shows the distribution and audit line of the seed certificate (T-CER-10)', async () => {
    const { element } = await render('CERT-000125');
    const counts = Array.from(element.querySelectorAll('li[data-status] strong'), (node) =>
      node.textContent?.trim(),
    );

    expect(counts).toEqual(['10', '3', '6', '2', '3']);
    expect(element.textContent).toContain('Creado el 05/09/2026 por Ana López Ramírez');
  });

  it('offers "Administrar folios" to ADMIN when there are folios', async () => {
    const { action } = await render('CERT-000125');

    expect(action()?.textContent?.trim()).toBe('Administrar folios');
    expect(action()?.getAttribute('href')).toBe('/certificados/CERT-000125/folios');
  });

  it('offers "Generar folios" to ADMIN without folios', async () => {
    const { action } = await render('CERT-000126');

    expect(action()?.textContent?.trim()).toBe('Generar folios');
  });

  it('offers only "Ver folios" to USUARIO (T-PER-01, FE-3)', async () => {
    const { element, action } = await render('CERT-000126', BASIC_USER);

    expect(action()?.textContent?.trim()).toBe('Ver folios');
    expect(element.textContent).not.toContain('Generar folios');
  });

  it('shows the not found state (T-CER-11)', async () => {
    const { element } = await render('CERT-999999');

    expect(element.textContent).toContain('No encontramos este certificado');
    expect(element.querySelector('a')?.getAttribute('href')).toBe('/certificados');
  });
});
