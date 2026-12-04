import { firstValueFrom } from 'rxjs';
import { CertificateDraft, CertificateQuery } from '../certificate.model';
import { FolioQuery, emptyFolioCounts } from '../folio.model';
import { LOCAL_ACTOR, LocalCertificatesRepository } from './local-certificates.repository';

const NOW = new Date('2026-12-07T15:30:00.000Z');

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
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    repository = new LocalCertificatesRepository();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function ids(filters: Omit<CertificateQuery, 'page' | 'pageSize'>): Promise<string[]> {
    const page = await firstValueFrom(repository.list({ page: 1, pageSize: 10, ...filters }));
    return page.items.map((item) => item.id);
  }

  async function codes(
    certificateId: string,
    filters: Omit<FolioQuery, 'page' | 'pageSize'>,
  ): Promise<string[]> {
    const page = await firstValueFrom(
      repository.listFolios(certificateId, { page: 1, pageSize: 50, ...filters }),
    );
    return page.items.map((folio) => folio.code);
  }

  describe('list', () => {
    it('paginates and reports the total', async () => {
      const page = await firstValueFrom(repository.list({ page: 2, pageSize: 2 }));
      expect(page.total).toBe(6);
      expect(page.items.map((item) => item.id)).toEqual(['CERT-000127', 'CERT-000128']);
    });

    it('filters by partial id ignoring case', async () => {
      expect(await ids({ id: 'cert-000127' })).toEqual(['CERT-000127']);
      expect(await ids({ id: '0130' })).toEqual(['CERT-000130']);
    });

    it('filters by promotion or subpromotion ignoring case and accents', async () => {
      expect(await ids({ promotion: 'GEO' })).toEqual(['CERT-000125']);
      expect(await ids({ promotion: 'ETAPA ii' })).toEqual(['CERT-000128']);
      expect(await ids({ promotion: 'bajio' })).toEqual(['CERT-000130']);
    });

    it('filters by type and status and combines filters', async () => {
      expect(await ids({ type: 'Retail' })).toEqual(['CERT-000127', 'CERT-000129']);
      expect(await ids({ status: 'Vencido' })).toEqual(['CERT-000129']);
      expect(await ids({ type: 'Retail', status: 'Activo' })).toEqual(['CERT-000127']);
    });

    it('filters by expiry date up to and including expiresBefore', async () => {
      expect(await ids({ expiresBefore: '2027-01-31' })).toEqual(['CERT-000129', 'CERT-000130']);
      expect(await ids({ expiresBefore: '2027-01-30' })).toEqual(['CERT-000129']);
      expect(
        await ids({ expiresBefore: '2027-12-31', type: 'Constructora', status: 'Activo' }),
      ).toEqual(['CERT-000125', 'CERT-000126']);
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
      (page.items[0].folioCounts as Record<string, number>)['Vigente'] = 999;
      const again = await firstValueFrom(repository.getById('CERT-000125'));
      expect(again?.authorizedRpts).toEqual(['Centro', 'Norte']);
      expect(again?.folioCounts.Vigente).toBe(10);
    });
  });

  it('lists the distinct types sorted', async () => {
    expect(await firstValueFrom(repository.types())).toEqual([
      'Constructora',
      'Inmobiliaria',
      'Retail',
      'Servicios',
    ]);
  });

  it('returns null for an unknown certificate', async () => {
    expect(await firstValueFrom(repository.getById('CERT-999999'))).toBeNull();
  });

  describe('seed', () => {
    it('has a certificate with folios in the 5 states and consistent counters', async () => {
      const certificate = await firstValueFrom(repository.getById('CERT-000125'));
      expect(certificate?.folioCounts).toEqual({
        Vigente: 10,
        Reservado: 3,
        Utilizado: 6,
        'Robo / Extravío': 2,
        Caducado: 3,
      });
      expect(certificate?.availableFolios).toBe(16);
      expect(certificate?.usedAmount).toBe(12000);
      expect(certificate?.createdBy).toBe('Ana López Ramírez');
    });

    it('has a certificate without folios', async () => {
      const certificate = await firstValueFrom(repository.getById('CERT-000126'));
      expect(certificate?.folioCounts).toEqual(emptyFolioCounts());
      expect(certificate?.availableFolios).toBe(certificate?.totalFolios);
      expect(await firstValueFrom(repository.listAllFolios('CERT-000126'))).toEqual([]);
    });

    it('fills redemption data only for reserved and used folios', async () => {
      const folios = await firstValueFrom(repository.listAllFolios('CERT-000125'));
      const used = folios.filter((folio) => folio.status === 'Utilizado');
      const reserved = folios.filter((folio) => folio.status === 'Reservado');
      const others = folios.filter((folio) => !['Utilizado', 'Reservado'].includes(folio.status));
      expect(used.every((f) => f.redeemedAt && f.billingAccount && f.srNumber)).toBe(true);
      expect(reserved.every((f) => f.billingAccount && !f.redeemedAt && !f.srNumber)).toBe(true);
      expect(others.every((f) => !f.billingAccount && !f.redeemedAt && !f.srNumber)).toBe(true);
    });
  });

  describe('create', () => {
    it('assigns the next sequential id, initial counters and audit fields', async () => {
      const created = await firstValueFrom(repository.create(DRAFT));
      expect(created.id).toBe('CERT-000131');
      expect(created.promotion).toBe('Nueva promo');
      expect(created.totalAmount).toBe(1000.13);
      expect(created.availableFolios).toBe(20);
      expect(created.usedAmount).toBe(0);
      expect(created.folioCounts).toEqual(emptyFolioCounts());
      expect(created.createdAt).toBe(NOW.toISOString());
      expect(created.createdBy).toBe(LOCAL_ACTOR);
      expect(created.status).toBe('Activo');
      expect((await firstValueFrom(repository.create(DRAFT))).id).toBe('CERT-000132');
    });

    it('rejects an expiry date that is not in the future', async () => {
      await expect(
        firstValueFrom(repository.create({ ...DRAFT, expiresAt: '2000-01-01' })),
      ).rejects.toThrow('La fecha de caducidad debe ser posterior a hoy.');
    });

    it('rejects an invalid draft', async () => {
      await expect(firstValueFrom(repository.create({ ...DRAFT, totalFolios: 0 }))).rejects.toThrow(
        'Revisa los campos obligatorios',
      );
    });
  });

  describe('generateFolios', () => {
    it('creates Vigente folios and updates availability, used amount and counts', async () => {
      const folios = await firstValueFrom(
        repository.generateFolios('CERT-000126', { quantity: 3, amountPerFolio: 100.126 }),
      );
      expect(folios.map((folio) => folio.code)).toEqual([
        'FOL-000126-000050',
        'FOL-000126-000051',
        'FOL-000126-000052',
      ]);
      expect(folios.every((folio) => folio.status === 'Vigente' && folio.amount === 100.13)).toBe(
        true,
      );
      expect(folios[0].promotion).toBe('ARA');
      expect(folios[0].generatedAt).toBe(NOW.toISOString());

      const certificate = await firstValueFrom(repository.getById('CERT-000126'));
      expect(certificate?.availableFolios).toBe(27);
      expect(certificate?.usedAmount).toBe(300.39);
      expect(certificate?.folioCounts).toEqual({ ...emptyFolioCounts(), Vigente: 3 });
    });

    it('keeps the folio sequence global across certificates', async () => {
      await firstValueFrom(
        repository.generateFolios('CERT-000126', { quantity: 2, amountPerFolio: 10 }),
      );
      const other = await firstValueFrom(
        repository.generateFolios('CERT-000125', { quantity: 1, amountPerFolio: 10 }),
      );
      expect(other[0].code).toBe('FOL-000125-000052');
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
      expect(await firstValueFrom(repository.listAllFolios('CERT-000128'))).toHaveLength(5);
    });

    it('rejects a batch above the balance without changing state', async () => {
      await expect(
        firstValueFrom(
          repository.generateFolios('CERT-000127', { quantity: 38, amountPerFolio: 1000 }),
        ),
      ).rejects.toThrow('supera el saldo disponible');
      const certificate = await firstValueFrom(repository.getById('CERT-000127'));
      expect(certificate?.availableFolios).toBe(38);
      expect(certificate?.usedAmount).toBe(3000);
    });
  });

  describe('folios', () => {
    it('lists only the certificate folios, paginated', async () => {
      const page = await firstValueFrom(
        repository.listFolios('CERT-000125', { page: 2, pageSize: 10 }),
      );
      expect(page.total).toBe(24);
      expect(page.items.map((folio) => folio.code)).toEqual(
        Array.from({ length: 10 }, (_, i) => `FOL-000125-${String(11 + i).padStart(6, '0')}`),
      );
      expect(await firstValueFrom(repository.listAllFolios('CERT-000127'))).toHaveLength(12);
    });

    it('filters by status', async () => {
      expect(await codes('CERT-000125', { status: 'Utilizado' })).toHaveLength(6);
      expect(await codes('CERT-000125', { status: 'Reservado' })).toEqual([
        'FOL-000125-000011',
        'FOL-000125-000012',
        'FOL-000125-000013',
      ]);
    });

    it('filters by partial code and billing account, ignoring case', async () => {
      expect(await codes('CERT-000125', { code: 'fol-000125-00002' })).toEqual([
        'FOL-000125-000020',
        'FOL-000125-000021',
        'FOL-000125-000022',
        'FOL-000125-000023',
        'FOL-000125-000024',
      ]);
      expect(await codes('CERT-000125', { billingAccount: 'ba-100011' })).toEqual([
        'FOL-000125-000011',
      ]);
    });

    it('computes the total after filtering', async () => {
      const page = await firstValueFrom(
        repository.listFolios('CERT-000125', { page: 1, pageSize: 2, status: 'Vigente' }),
      );
      expect(page.items).toHaveLength(2);
      expect(page.total).toBe(10);
    });

    it('changes the status of the selected folios only and updates the counts', async () => {
      const folios = await firstValueFrom(
        repository.generateFolios('CERT-000126', { quantity: 3, amountPerFolio: 10 }),
      );
      await firstValueFrom(
        repository.updateFolioStatus(
          'CERT-000126',
          [folios[0].code, folios[2].code],
          'Robo / Extravío',
        ),
      );
      await firstValueFrom(
        repository.updateFolioStatus('CERT-000126', [folios[1].code], 'Caducado'),
      );

      const all = await firstValueFrom(repository.listAllFolios('CERT-000126'));
      expect(all.map((folio) => folio.status)).toEqual([
        'Robo / Extravío',
        'Caducado',
        'Robo / Extravío',
      ]);
      const certificate = await firstValueFrom(repository.getById('CERT-000126'));
      expect(certificate?.folioCounts).toEqual({
        ...emptyFolioCounts(),
        'Robo / Extravío': 2,
        Caducado: 1,
      });
    });

    it('rejects the whole change when a folio is not Vigente (T-FOL-12)', async () => {
      await expect(
        firstValueFrom(
          repository.updateFolioStatus(
            'CERT-000125',
            ['FOL-000125-000001', 'FOL-000125-000011'],
            'Caducado',
          ),
        ),
      ).rejects.toThrow('Solo se pueden marcar folios vigentes. Revisa FOL-000125-000011');
      const certificate = await firstValueFrom(repository.getById('CERT-000125'));
      expect(certificate?.folioCounts.Vigente).toBe(10);
      expect(certificate?.folioCounts.Caducado).toBe(3);
    });

    it('rejects folios of another certificate', async () => {
      await expect(
        firstValueFrom(
          repository.updateFolioStatus('CERT-000127', ['FOL-000125-000001'], 'Caducado'),
        ),
      ).rejects.toThrow('No encontramos el folio FOL-000125-000001 en este certificado.');
    });

    it('rejects an unknown certificate', async () => {
      await expect(
        firstValueFrom(repository.updateFolioStatus('CERT-999999', ['X'], 'Caducado')),
      ).rejects.toThrow('No se encontró el certificado seleccionado.');
    });
  });
});
