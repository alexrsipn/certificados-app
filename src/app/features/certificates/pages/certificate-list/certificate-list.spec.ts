import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { NEVER, of } from 'rxjs';
import { SessionUser } from '../../../../core/auth/auth.model';
import { SessionStore } from '../../../../core/auth/session.store';
import { ADMIN_USER, BASIC_USER } from '../../../../core/auth/testing';
import { QueryMemory } from '../../../../core/layout/query-memory';
import { CertificateFormModal } from '../../components/certificate-form-modal/certificate-form-modal';
import { CertificatesRepository } from '../../data/certificates.repository';
import { LocalCertificatesRepository } from '../../data/local/local-certificates.repository';
import { CertificateList } from './certificate-list';

registerLocaleData(localeEsMx);

async function render(url = '/certificados', user: SessionUser = ADMIN_USER, empty = false) {
  const repository = new LocalCertificatesRepository();
  if (empty) {
    vi.spyOn(repository, 'list').mockReturnValue(
      of({ items: [], total: 0, page: 1, pageSize: 10 }),
    );
  }
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'certificados', component: CertificateList }]),
      { provide: LOCALE_ID, useValue: 'es-MX' },
      { provide: CertificatesRepository, useValue: repository },
    ],
  });
  TestBed.inject(SessionStore).set(user);
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  await harness.fixture.whenStable();
  const element = harness.routeNativeElement as HTMLElement;
  const button = (text: string) =>
    Array.from(element.querySelectorAll('button')).find((item) => item.textContent?.includes(text));
  const rowIds = () =>
    Array.from(element.querySelectorAll('tbody tr td:first-child > a'), (cell) =>
      cell.textContent?.trim(),
    );
  const control = (name: string) =>
    element.querySelector<HTMLInputElement>(`[formControlName="${name}"]`)!;
  return { harness, element, button, rowIds, control, repository, router: TestBed.inject(Router) };
}

describe('CertificateList (P01)', () => {
  it('fills the form and the table from the URL', async () => {
    const { rowIds, control } = await render('/certificados?type=Retail&status=Activo');

    expect(control('type').value).toBe('Retail');
    expect(control('status').value).toBe('Activo');
    expect(rowIds()).toEqual(['CERT-000127']);
  });

  it('writes the filters to the URL only on submit and goes back to page 1', async () => {
    const { harness, element, control, rowIds, router } = await render(
      '/certificados?id=zzz&page=2',
    );
    const id = control('id');

    id.value = ' 000125 ';
    id.dispatchEvent(new Event('input'));
    expect(router.url).toBe('/certificados?id=zzz&page=2');

    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();

    expect(router.url).toBe('/certificados?id=000125');
    expect(rowIds()).toEqual(['CERT-000125']);
  });

  it('shows "no matches" and clears the filters (T-CER-02, T-CER-03)', async () => {
    const { harness, element, button, rowIds, router } = await render('/certificados?id=zzz');
    expect(element.textContent).toContain('No hay coincidencias');

    button('Limpiar filtros')!.click();
    await harness.fixture.whenStable();

    expect(router.url).toBe('/certificados');
    expect(rowIds().length).toBeGreaterThan(1);
  });

  it('reloads only the table when the same search is submitted again', async () => {
    const { harness, element, repository, router } = await render('/certificados?type=Retail');
    const list = vi.spyOn(repository, 'list');

    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();

    expect(list).toHaveBeenCalledTimes(1);
    expect(router.url).toBe('/certificados?type=Retail');
  });

  it('keeps the previous rows while the new results load', async () => {
    const { harness, element, repository, rowIds, control } = await render();
    const before = rowIds();
    vi.spyOn(repository, 'list').mockReturnValue(NEVER);

    control('id').value = 'zzz';
    control('id').dispatchEvent(new Event('input'));
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    // La carga queda pendiente a propósito: no se puede esperar a `whenStable`.
    await new Promise((resolve) => setTimeout(resolve, 20));
    harness.detectChanges();

    expect(rowIds()).toEqual(before);
    expect(element.textContent).toContain('Cargando…');
  });

  it('remembers the search to come back to it', async () => {
    await render('/certificados?type=Retail');

    expect(TestBed.inject(QueryMemory).get('/certificados')).toEqual({ type: 'Retail' });
  });

  it('sends an out-of-range page to the last one', async () => {
    const { harness, rowIds, router } = await render('/certificados?page=99');
    await harness.fixture.whenStable();

    expect(router.url).toBe('/certificados');
    expect(rowIds().length).toBeGreaterThan(0);
  });

  it('links the ID and keeps the row icon out of the keyboard order', async () => {
    const { element } = await render();

    expect(element.querySelector('tbody td a')?.getAttribute('href')).toBe(
      '/certificados/CERT-000125',
    );
    expect(element.querySelector('[data-row-open]')?.getAttribute('tabindex')).toBe('-1');
    expect(element.textContent).not.toContain('Ver detalle');
  });

  it('starts with the filters folded on small screens and counts the active ones', async () => {
    const { harness, element } = await render('/certificados?type=Retail&status=Activo');
    const toggle = element.querySelector<HTMLButtonElement>('[data-filters-toggle]')!;

    expect(toggle.textContent).toContain('(2)');
    expect(element.querySelector('form')!.classList).toContain('max-sm:hidden');

    toggle.click();
    await harness.fixture.whenStable();

    expect(element.querySelector('form')!.classList).not.toContain('max-sm:hidden');
  });

  it('shows the "no data" empty state without filters', async () => {
    const { element, button } = await render('/certificados', ADMIN_USER, true);

    expect(element.textContent).toContain('Aún no hay certificados');
    expect(button('Limpiar filtros')).toBeUndefined();
  });

  it('opens the modal and goes to the new certificate after saving (FE-4)', async () => {
    const { harness, element, button, router } = await render();
    button('Generar certificado')!.click();
    await harness.fixture.whenStable();
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    const modal = harness.fixture.debugElement.query(By.directive(CertificateFormModal));
    (modal.componentInstance as CertificateFormModal).created.emit({ id: 'CERT-000131' } as never);
    await harness.fixture.whenStable();

    expect(element.querySelector('app-certificate-form-modal')).toBeNull();
    expect(navigate).toHaveBeenCalledWith(['CERT-000131'], expect.anything());
  });

  it('shows "+ Generar certificado" only to ADMIN (T-PER-01)', async () => {
    expect((await render()).button('Generar certificado')).toBeDefined();
    TestBed.resetTestingModule();
    expect(
      (await render('/certificados', BASIC_USER)).button('Generar certificado'),
    ).toBeUndefined();
  });
});
