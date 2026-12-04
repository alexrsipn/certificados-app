import { firstValueFrom } from 'rxjs';
import { CertificateDraft } from '../certificate.model';
import { LocalCertificatesRepository } from './local-certificates.repository';

const DRAFT: CertificateDraft = {
  promotion: '  Nueva promo ',
  subpromotion: 'Sub',
  description: 'Desc',
  type: 'Servicios',
  expiresAt: '2099-06-30',
  validateAddress: true,
  totalAmount: 1000.126,
  authorizedRpts: ['Centro'],
  totalFolios: 20,
};

describe('LocalCertificatesRepository', () => {
  let repository: LocalCertificatesRepository;

  beforeEach(() => {
    repository = new LocalCertificatesRepository();
  });

  describe('list', () => {
    it('paginates and reports the total', async () => {
      const page = await firstValueFrom(repository.list({ page: 2, pageSize: 2 }));
      expect(page.total).toBe(5);
      expect(page.items.map((item) => item.id)).toEqual(['CERT-000127', 'CERT-000128']);
    });

    it('searches by id, promotion and subpromotion ignoring case and accents', async () => {
      const byId = await firstValueFrom(
        repository.list({ page: 1, pageSize: 10, search: 'cert-000127' }),
      );
      const byPromotion = await firstValueFrom(
        repository.list({ page: 1, pageSize: 10, search: 'GEO' }),
      );
      const bySubpromotion = await firstValueFrom(
        repository.list({ page: 1, pageSize: 10, search: 'ETAPA ii' }),
      );
      expect(byId.items.map((item) => item.id)).toEqual(['CERT-000127']);
      expect(byPromotion.items.map((item) => item.id)).toEqual(['CERT-000125']);
      expect(bySubpromotion.items.map((item) => item.id)).toEqual(['CERT-000128']);
    });

    it('filters by type and status and combines filters', async () => {
      const retail = await firstValueFrom(
        repository.list({ page: 1, pageSize: 10, type: 'Retail' }),
      );
      const vencido = await firstValueFrom(
        repository.list({ page: 1, pageSize: 10, status: 'Vencido' }),
      );
      const both = await firstValueFrom(
        repository.list({ page: 1, pageSize: 10, type: 'Retail', status: 'Activo' }),
      );
      expect(retail.total).toBe(2);
      expect(vencido.items.map((item) => item.id)).toEqual(['CERT-000129']);
      expect(both.items.map((item) => item.id)).toEqual(['CERT-000127']);
    });

    it('computes the total after filtering, not after paginating', async () => {
      const page = await firstValueFrom(
        repository.list({ page: 1, pageSize: 1, type: 'Constructora' }),
      );
      expect(page.items).toHaveLength(1);
      expect(page.total).toBe(2);
    });

    it('does not expose internal state to callers', async () => {
      const page = await firstValueFrom(repository.list({ page: 1, pageSize: 1 }));
      page.items[0].authorizedRpts.push('Hack');
      const again = await firstValueFrom(repository.getById('CERT-000125'));
      expect(again?.authorizedRpts).toEqual(['Centro', 'Norte']);
    });
  });

  it('lists the distinct types sorted', async () => {
    expect(await firstValueFrom(repository.types())).toEqual([
      'Constructora',
      'Inmobiliaria',
      'Retail',
    ]);
  });

  it('returns null for an unknown certificate', async () => {
    expect(await firstValueFrom(repository.getById('CERT-999999'))).toBeNull();
  });

  describe('create', () => {
    it('assigns the next sequential id and initial counters', async () => {
      const created = await firstValueFrom(repository.create(DRAFT));
      expect(created.id).toBe('CERT-000130');
      expect(created.promotion).toBe('Nueva promo');
      expect(created.totalAmount).toBe(1000.13);
      expect(created.availableFolios).toBe(20);
      expect(created.reservedFolios).toBe(0);
      expect(created.usedAmount).toBe(0);
      expect(created.status).toBe('Activo');
      expect((await firstValueFrom(repository.create(DRAFT))).id).toBe('CERT-000131');
    });

    it('creates an expired certificate as Vencido', async () => {
      const created = await firstValueFrom(
        repository.create({ ...DRAFT, expiresAt: '2000-01-01' }),
      );
      expect(created.status).toBe('Vencido');
    });

    it('rejects an invalid draft', async () => {
      await expect(firstValueFrom(repository.create({ ...DRAFT, totalFolios: 0 }))).rejects.toThrow(
        'Revisa los campos obligatorios',
      );
    });
  });

  describe('generateFolios', () => {
    it('creates Vigente folios and updates availability and used amount', async () => {
      const folios = await firstValueFrom(
        repository.generateFolios('CERT-000126', { quantity: 3, amountPerFolio: 100.126 }),
      );
      expect(folios.map((folio) => folio.code)).toEqual([
        'FOL-000126-000001',
        'FOL-000126-000002',
        'FOL-000126-000003',
      ]);
      expect(folios.every((folio) => folio.status === 'Vigente' && folio.amount === 100.13)).toBe(
        true,
      );
      expect(folios[0].promotion).toBe('ARA');

      const certificate = await firstValueFrom(repository.getById('CERT-000126'));
      expect(certificate?.availableFolios).toBe(317);
      expect(certificate?.usedAmount).toBe(180300.39);
    });

    it('keeps the folio sequence global across certificates', async () => {
      await firstValueFrom(
        repository.generateFolios('CERT-000126', { quantity: 2, amountPerFolio: 10 }),
      );
      const other = await firstValueFrom(
        repository.generateFolios('CERT-000125', { quantity: 1, amountPerFolio: 10 }),
      );
      expect(other[0].code).toBe('FOL-000125-000003');
    });

    it('rejects an unknown certificate', async () => {
      await expect(
        firstValueFrom(
          repository.generateFolios('CERT-999999', { quantity: 1, amountPerFolio: 10 }),
        ),
      ).rejects.toThrow('No se encontró el certificado seleccionado.');
    });

    it('rejects an inactive certificate without changing state', async () => {
      await expect(
        firstValueFrom(
          repository.generateFolios('CERT-000128', { quantity: 1, amountPerFolio: 10 }),
        ),
      ).rejects.toThrow('Solo se pueden emitir folios para certificados activos.');
      expect(await firstValueFrom(repository.listAllFolios('CERT-000128'))).toEqual([]);
    });

    it('rejects a batch above the balance without changing state', async () => {
      await expect(
        firstValueFrom(
          repository.generateFolios('CERT-000127', { quantity: 100, amountPerFolio: 1000 }),
        ),
      ).rejects.toThrow('supera el saldo disponible');
      const certificate = await firstValueFrom(repository.getById('CERT-000127'));
      expect(certificate?.availableFolios).toBe(246);
      expect(certificate?.usedAmount).toBe(76200);
    });
  });

  describe('folios', () => {
    it('lists only the certificate folios, paginated', async () => {
      await firstValueFrom(
        repository.generateFolios('CERT-000126', { quantity: 5, amountPerFolio: 10 }),
      );
      await firstValueFrom(
        repository.generateFolios('CERT-000125', { quantity: 2, amountPerFolio: 10 }),
      );

      const page = await firstValueFrom(
        repository.listFolios('CERT-000126', { page: 2, pageSize: 2 }),
      );
      expect(page.total).toBe(5);
      expect(page.items.map((folio) => folio.code)).toEqual([
        'FOL-000126-000003',
        'FOL-000126-000004',
      ]);
      expect(await firstValueFrom(repository.listAllFolios('CERT-000125'))).toHaveLength(2);
    });

    it('changes the status of the selected folios only', async () => {
      const folios = await firstValueFrom(
        repository.generateFolios('CERT-000126', { quantity: 3, amountPerFolio: 10 }),
      );
      await firstValueFrom(
        repository.updateFolioStatus([folios[0].code, folios[2].code], 'Robo / Extravío'),
      );
      await firstValueFrom(repository.updateFolioStatus([folios[1].code], 'Caducado'));

      const all = await firstValueFrom(repository.listAllFolios('CERT-000126'));
      expect(all.map((folio) => folio.status)).toEqual([
        'Robo / Extravío',
        'Caducado',
        'Robo / Extravío',
      ]);
    });
  });
});
