import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { firstValueFrom } from 'rxjs';
import { SessionUser } from '../../../../core/auth/auth.model';
import { SessionStore } from '../../../../core/auth/session.store';
import { ADMIN_USER, BASIC_USER } from '../../../../core/auth/testing';
import { ToastService } from '../../../../shared/ui/toast/toast.service';
import { CertificatesRepository } from '../../data/certificates.repository';
import { LocalCertificatesRepository } from '../../data/local/local-certificates.repository';
import { FolioExportService } from '../../services/folio-export.service';
import { FolioManagement } from './folio-management';

registerLocaleData(localeEsMx);

interface RenderOptions {
  readonly user?: SessionUser;
  readonly before?: (repository: CertificatesRepository) => Promise<unknown>;
}

async function render(url: string, { user = ADMIN_USER, before }: RenderOptions = {}) {
  const exportFolios = vi.fn(async () => 24);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'certificados/:id/folios', component: FolioManagement }]),
      { provide: LOCALE_ID, useValue: 'es-MX' },
      { provide: CertificatesRepository, useClass: LocalCertificatesRepository },
      { provide: FolioExportService, useValue: { exportFolios } },
    ],
  });
  TestBed.inject(SessionStore).set(user);
  const repository = TestBed.inject(CertificatesRepository);
  await before?.(repository);
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  await harness.fixture.whenStable();
  const element = harness.routeNativeElement as HTMLElement;

  const stable = () => harness.fixture.whenStable();
  const query = <T extends HTMLElement = HTMLElement>(selector: string) =>
    element.querySelector<T>(selector);
  const rows = () => Array.from(element.querySelectorAll<HTMLElement>('tbody tr[data-code]'));
  /** Botón del diálogo de confirmación por su texto. */
  const dialogButton = (text: string) =>
    Array.from(element.querySelectorAll<HTMLButtonElement>('app-confirm-dialog button')).find(
      (button) => button.textContent?.trim() === text,
    );
  const text = () => element.textContent!.replace(/\s+/g, ' ');
  async function check(code: string) {
    const box = query<HTMLInputElement>(`tr[data-code="${code}"] input[type="checkbox"]`)!;
    box.checked = true;
    box.dispatchEvent(new Event('change'));
    await stable();
  }
  async function click(button: HTMLElement | undefined | null) {
    button!.click();
    await stable();
  }
  return {
    harness,
    element,
    repository,
    exportFolios,
    stable,
    query,
    rows,
    dialogButton,
    text,
    check,
    click,
  };
}

describe('FolioManagement (P04)', () => {
  it('shows the header, metrics and the way back to the detail', async () => {
    const { element, text, query } = await render('/certificados/CERT-000125/folios');

    expect(element.querySelector('h1')?.textContent).toContain('Folios · CERT-000125');
    expect(query('a')?.getAttribute('href')).toBe('/certificados/CERT-000125');
    const metrics = query('[data-metrics]')!.textContent!.replace(/\s+/g, ' ');
    expect(metrics).toContain('Folios autorizados 40 16 por emitir');
    expect(metrics).toContain('Folios emitidos 24 10 vigentes');
    expect(metrics).toContain('Saldo del certificado $38,000.00');
    expect(metrics).toContain('Caducidad 31/12/2027');
    expect(text()).not.toContain('Generar folios');
  });

  it('starts in Generar mode without folios and switches to Administrar after processing (T-FOL-01)', async () => {
    const { element, query, stable, rows, text } = await render('/certificados/CERT-000126/folios');
    expect(query('[data-mode="generate"]')).not.toBeNull();
    expect(query('[data-export]')).toBeNull();
    expect(query('[data-metrics]')!.textContent!.replace(/\s+/g, ' ')).toContain(
      'Folios emitidos 0 Aún sin emitir',
    );

    const [quantity, amount] = Array.from(element.querySelectorAll<HTMLInputElement>('form input'));
    quantity.value = '3';
    quantity.dispatchEvent(new Event('input'));
    amount.value = '250';
    amount.dispatchEvent(new Event('input'));
    await stable();
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await stable();
    expect(query('[data-mode="generate"] [data-review]')).not.toBeNull();
    query('[data-process]')!.click();
    await stable();

    expect(query('[data-mode="manage"]')).not.toBeNull();
    expect(rows()).toHaveLength(3);
    expect(text()).toContain('Folios emitidos 3');
    expect(TestBed.inject(ToastService).toasts()[0].message).toBe(
      '3 folios generados: FOL-000126-000050 a FOL-000126-000052.',
    );
    // Los folios nuevos se marcan y el foco va a los resultados, no a <body> (F2, F3).
    expect(element.querySelectorAll('[data-recent]')).toHaveLength(3);
    expect(document.activeElement).toBe(query('[data-mode="manage"]'));
  });

  it('reads the filters from the URL (T-FOL-09)', async () => {
    const { rows, query } = await render('/certificados/CERT-000125/folios?status=Utilizado');

    expect(rows()).toHaveLength(6);
    expect(query<HTMLSelectElement>('select')!.value).toBe('Utilizado');
  });

  it('only lets Vigente folios be selected; "select all" takes those of the page (T-FOL-12)', async () => {
    const { rows, query, stable, text } = await render(
      '/certificados/CERT-000125/folios?pageSize=25',
    );
    expect(rows()).toHaveLength(24);
    expect(query<HTMLInputElement>('tr[data-code="FOL-000125-000011"] input')!.disabled).toBe(true);

    const all = query<HTMLInputElement>('[data-select-all]')!;
    all.checked = true;
    all.dispatchEvent(new Event('change'));
    await stable();

    expect(text()).toContain('10 seleccionados');
  });

  it('asks for confirmation before changing the status and then applies it (T-FOL-11, FE-8)', async () => {
    const { element, repository, query, check, click, dialogButton, text } = await render(
      '/certificados/CERT-000125/folios',
    );
    const caducar = query<HTMLButtonElement>('[data-status-action="Caducado"]')!;
    expect(caducar.disabled).toBe(true);

    await check('FOL-000125-000001');
    await check('FOL-000125-000002');
    await click(caducar);

    expect(query('app-confirm-dialog')?.textContent).toContain(
      '¿Marcar 2 folios como "Caducado"? Esta acción no se puede deshacer.',
    );
    const listed = Array.from(
      element.querySelectorAll('app-confirm-dialog [data-confirm-codes] li'),
      (node) => node.textContent?.trim(),
    );
    expect(listed).toEqual(['FOL-000125-000001', 'FOL-000125-000002']);
    let all = await firstValueFrom(repository.listAllFolios('CERT-000125'));
    expect(all[0].status).toBe('Vigente');

    await click(dialogButton('Caducar'));
    expect(element.querySelector('app-confirm-dialog')).toBeNull();
    all = await firstValueFrom(repository.listAllFolios('CERT-000125'));
    expect(all.slice(0, 3).map((folio) => folio.status)).toEqual([
      'Caducado',
      'Caducado',
      'Vigente',
    ]);
    expect(text()).toContain('0 seleccionados');
    // El botón que abrió el diálogo queda deshabilitado: el foco va al contador (F1).
    expect(document.activeElement).toBe(query('[data-selection-status]'));
    expect(TestBed.inject(ToastService).toasts()[0].message).toBe(
      '2 folios marcados como "Caducado".',
    );
  });

  it('shows the amount and a sample of codes for more than 5 folios (F5)', async () => {
    const { query, stable, click } = await render('/certificados/CERT-000125/folios');
    const all = query<HTMLInputElement>('[data-select-all]')!;
    all.checked = true;
    all.dispatchEvent(new Event('change'));
    await stable();
    await click(query('[data-status-action="Robo / Extravío"]'));

    const dialog = query('app-confirm-dialog')!;
    expect(dialog.textContent).toContain('¿Marcar 10 folios como');
    expect(
      dialog.querySelector('[data-confirm-total]')?.textContent?.replace(/\s+/g, ' '),
    ).toContain('10 folios · $5,000.00');
    const listed = Array.from(dialog.querySelectorAll('[data-confirm-codes] li'), (node) =>
      node.textContent?.trim(),
    );
    expect(listed).toEqual([
      'FOL-000125-000001',
      'FOL-000125-000002',
      'FOL-000125-000003',
      'y 7 más',
    ]);
  });

  it('does nothing when the confirmation is cancelled', async () => {
    const { repository, query, check, click, dialogButton } = await render(
      '/certificados/CERT-000125/folios',
    );
    await check('FOL-000125-000001');
    await click(query('[data-status-action="Robo / Extravío"]'));
    await click(dialogButton('Cancelar'));

    expect(query('app-confirm-dialog')).toBeNull();
    const all = await firstValueFrom(repository.listAllFolios('CERT-000125'));
    expect(all[0].status).toBe('Vigente');
  });

  it('offers "Emitir folios adicionales" in a modal while there are folios and balance (T-FOL-08)', async () => {
    const { harness, element, query, click, stable, text } = await render(
      '/certificados/CERT-000125/folios',
    );
    await click(query('[data-issue-more]'));

    const modal = query('app-modal')!;
    expect(modal.textContent).toContain('Emitir folios adicionales');
    expect(modal.textContent).not.toContain('Emisión por lote');

    const [quantity, amount] = Array.from(modal.querySelectorAll<HTMLInputElement>('input'));
    quantity.value = '2';
    quantity.dispatchEvent(new Event('input'));
    amount.value = '100';
    amount.dispatchEvent(new Event('input'));
    await stable();
    const footerButton = (label: string) =>
      Array.from(modal.querySelectorAll<HTMLButtonElement>('button')).find(
        (button) => button.textContent?.trim() === label,
      );
    await click(footerButton('Revisar'));
    expect(modal.querySelector('[data-review]')).not.toBeNull();
    expect(modal.textContent).toContain('CERT-000125 · GEO Desarrollos');
    await click(footerButton('Procesar'));
    await harness.fixture.whenStable();

    expect(query('app-modal')).toBeNull();
    expect(text()).toContain('Folios emitidos 26');
    expect(TestBed.inject(Router).url).toBe('/certificados/CERT-000125/folios?page=3');
    expect(
      Array.from(element.querySelectorAll('tr:has([data-recent])'), (row) =>
        row.getAttribute('data-code'),
      ),
    ).toEqual(['FOL-000125-000050', 'FOL-000125-000051']);
  });

  it('hides "Emitir folios adicionales" once the folios run out (T-FOL-08)', async () => {
    const { query } = await render('/certificados/CERT-000126/folios', {
      before: (repository) =>
        firstValueFrom(
          repository.generateFolios('CERT-000126', { quantity: 30, amountPerFolio: 100 }),
        ),
    });

    expect(query('[data-mode="manage"]')).not.toBeNull();
    expect(query('[data-issue-more]')).toBeNull();
  });

  it('explains why a certificate that cannot issue has no "Emitir" (T-FOL-05, F6, F7)', async () => {
    const { query } = await render('/certificados/CERT-000129/folios');

    expect(query('[data-mode="manage"]')).not.toBeNull();
    expect(query('[data-issue-more]')).toBeNull();
    const blocked = query<HTMLButtonElement>('[data-issue-more-blocked]')!;
    expect(blocked.disabled).toBe(true);
    expect(query('#issue-more-reason')?.textContent?.trim()).toBe(
      'No se pueden emitir más folios: el certificado está Vencido.',
    );
    expect(query('[data-expiry] app-status-badge')?.textContent?.trim()).toBe('Vencido');
  });

  it('suggests a folio of this certificate in the code filter (F8)', async () => {
    const { query } = await render('/certificados/CERT-000127/folios');

    expect(query<HTMLInputElement>('input[formcontrolname="code"]')!.placeholder).toBe(
      'Ej. FOL-000127-000001',
    );
  });

  it('exports every folio of the certificate', async () => {
    const { query, click, exportFolios } = await render('/certificados/CERT-000125/folios');
    await click(query('[data-export]'));

    expect(exportFolios).toHaveBeenCalledWith('CERT-000125');
    expect(TestBed.inject(ToastService).toasts()[0].message).toBe(
      'Excel descargado con 24 folios.',
    );
  });

  it('lets USUARIO consult and export but not change, issue or select (T-PER-04, T-PER-01)', async () => {
    const { query, rows } = await render('/certificados/CERT-000125/folios', {
      user: BASIC_USER,
    });

    expect(rows()).toHaveLength(10);
    expect(query('[data-export]')).not.toBeNull();
    expect(query('[data-bulk-actions]')).toBeNull();
    expect(query('[data-issue-more]')).toBeNull();
    expect(query('input[type="checkbox"]')).toBeNull();
  });

  it('shows USUARIO a read-only empty state without folios (FE-3)', async () => {
    const { query, text } = await render('/certificados/CERT-000126/folios', {
      user: BASIC_USER,
    });

    expect(query('[data-mode="empty"]')).not.toBeNull();
    expect(query('form')).toBeNull();
    expect(text()).toContain('Aún no hay folios emitidos');
  });

  it('shows the not found state', async () => {
    const { text, query } = await render('/certificados/CERT-999999/folios');

    expect(text()).toContain('No encontramos este certificado');
    expect(query('a')?.getAttribute('href')).toBe('/certificados');
  });
});
