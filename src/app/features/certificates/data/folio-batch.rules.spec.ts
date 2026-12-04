import { Certificate } from './certificate.model';
import { emptyFolioCounts } from './folio.model';
import {
  batchTotal,
  canIssueFolios,
  issueMoreBlocker,
  strandedAfterBatch,
  maxAmountPerFolio,
  validateFolioBatch,
} from './folio-batch.rules';

const NOW = new Date(2026, 11, 4, 12);

function certificate(overrides: Partial<Certificate> = {}): Certificate {
  return {
    id: 'CERT-000126',
    promotion: 'ARA',
    subpromotion: 'Los Olivos',
    description: '',
    type: 'Constructora',
    expiresAt: '2099-12-31',
    validateAddress: true,
    totalAmount: 1000,
    authorizedRpts: ['Centro'],
    totalFolios: 10,
    availableFolios: 10,
    usedAmount: 0,
    folioCounts: emptyFolioCounts(),
    createdAt: '2026-12-01T10:00:00-06:00',
    createdBy: 'Ana López Ramírez',
    status: 'Activo',
    ...overrides,
  };
}

describe('validateFolioBatch', () => {
  const message = (cert: Certificate, quantity: number, amountPerFolio: number) =>
    validateFolioBatch(cert, { quantity, amountPerFolio }, NOW)?.message ?? null;

  it('accepts a valid batch', () => {
    expect(validateFolioBatch(certificate(), { quantity: 5, amountPerFolio: 100 }, NOW)).toBeNull();
  });

  it.each(['Inactivo', 'Vencido'] as const)('rejects %s certificates (T-FOL-05)', (status) => {
    expect(
      validateFolioBatch(certificate({ status }), { quantity: 1, amountPerFolio: 10 }, NOW),
    ).toEqual({
      field: 'certificate',
      message: 'Solo se pueden emitir folios para certificados activos.',
    });
  });

  it('rejects an Activo certificate whose expiry date already passed', () => {
    expect(message(certificate({ expiresAt: '2026-12-03' }), 1, 10)).toBe(
      'No se pueden emitir folios: el certificado ya caducó.',
    );
    expect(message(certificate({ expiresAt: '2026-12-04' }), 1, 10)).toBeNull();
  });

  it.each([0, -1, 1.5, NaN])('rejects invalid quantity %s', (quantity) => {
    expect(validateFolioBatch(certificate(), { quantity, amountPerFolio: 10 }, NOW)).toEqual({
      field: 'quantity',
      message: 'Indica una cantidad entera mayor a cero.',
    });
  });

  it('rejects a quantity above the available folios (T-FOL-02)', () => {
    const cert = certificate({ availableFolios: 3 });
    expect(validateFolioBatch(cert, { quantity: 4, amountPerFolio: 10 }, NOW)).toEqual({
      field: 'quantity',
      message: 'Solo quedan 3 folios disponibles.',
    });
  });

  it('uses the singular message when one folio is left', () => {
    expect(message(certificate({ availableFolios: 1 }), 2, 10)).toBe(
      'Solo queda 1 folio disponible.',
    );
  });

  it.each([0, -5, NaN, Infinity, 0.001])('rejects invalid amount per folio %s', (amount) => {
    expect(validateFolioBatch(certificate(), { quantity: 1, amountPerFolio: amount }, NOW)).toEqual(
      {
        field: 'amountPerFolio',
        message: 'El monto por folio debe ser mayor a cero.',
      },
    );
  });

  it('rejects a batch above the available balance (total − used, T-FOL-03)', () => {
    const cert = certificate({ totalAmount: 1000, usedAmount: 900 });
    expect(validateFolioBatch(cert, { quantity: 2, amountPerFolio: 60 }, NOW)).toEqual({
      field: 'amountPerFolio',
      message: 'El monto total del lote supera el saldo disponible del certificado.',
    });
  });

  it('accepts a batch that exactly uses the remaining balance', () => {
    const cert = certificate({ totalAmount: 1000, usedAmount: 900 });
    expect(message(cert, 2, 50)).toBeNull();
  });

  it('compares amounts without floating point drift', () => {
    expect(message(certificate({ totalAmount: 0.3, usedAmount: 0 }), 3, 0.1)).toBeNull();
  });

  it('never exceeds the total when the amount does not divide evenly (T-FOL-04)', () => {
    const cert = certificate({ totalAmount: 500_000, totalFolios: 1200, availableFolios: 1200 });
    // 500,000 / 1,200 = 416.666… → 416.67 × 1,200 = 500,004 > 500,000.
    expect(message(cert, 1200, 416.67)).toBe(
      'El monto total del lote supera el saldo disponible del certificado.',
    );
    expect(message(cert, 1200, 416.66)).toBeNull();
  });
});

describe('maxAmountPerFolio', () => {
  it('rounds down to cents so the batch never exceeds the balance (T-FOL-04)', () => {
    const cert = certificate({ totalAmount: 500_000 });
    expect(maxAmountPerFolio(cert, 1200)).toBe(416.66);
    expect(maxAmountPerFolio(cert, 1)).toBe(500_000);
  });

  it('uses the available balance', () => {
    expect(maxAmountPerFolio(certificate({ totalAmount: 1000, usedAmount: 900.5 }), 3)).toBe(33.16);
  });

  it.each([0, -1, 1.5, NaN])('returns null for invalid quantity %s', (quantity) => {
    expect(maxAmountPerFolio(certificate(), quantity)).toBeNull();
  });
});

describe('canIssueFolios', () => {
  it('requires an active, unexpired certificate with folios and balance left (T-FOL-08)', () => {
    expect(canIssueFolios(certificate(), NOW)).toBe(true);
    expect(canIssueFolios(certificate({ status: 'Inactivo' }), NOW)).toBe(false);
    expect(canIssueFolios(certificate({ expiresAt: '2026-12-03' }), NOW)).toBe(false);
    expect(canIssueFolios(certificate({ availableFolios: 0 }), NOW)).toBe(false);
    expect(canIssueFolios(certificate({ usedAmount: 1000 }), NOW)).toBe(false);
  });
});

describe('batchTotal', () => {
  it('multiplies quantity by the rounded amount', () => {
    expect(batchTotal({ quantity: 3, amountPerFolio: 10.126 })).toBe(30.39);
  });

  it('returns 0 for non-finite input so the live total never shows NaN', () => {
    expect(batchTotal({ quantity: NaN, amountPerFolio: 10 })).toBe(0);
    expect(batchTotal({ quantity: 2, amountPerFolio: NaN })).toBe(0);
  });
});

describe('strandedAfterBatch', () => {
  it('warns when the batch uses every folio but leaves balance (F4)', () => {
    const cert = certificate({ totalAmount: 30_000, totalFolios: 30, availableFolios: 30 });
    expect(strandedAfterBatch(cert, { quantity: 30, amountPerFolio: 100 })).toEqual({
      kind: 'amount',
      amount: 27_000,
    });
  });

  it('warns when folios are left without balance to back them', () => {
    const cert = certificate({ totalAmount: 1000, availableFolios: 10 });
    expect(strandedAfterBatch(cert, { quantity: 4, amountPerFolio: 250 })).toEqual({
      kind: 'folios',
      folios: 6,
    });
  });

  it('is null when both run out together or both stay usable', () => {
    const cert = certificate({ totalAmount: 1000, availableFolios: 10 });
    expect(strandedAfterBatch(cert, { quantity: 10, amountPerFolio: 100 })).toBeNull();
    expect(strandedAfterBatch(cert, { quantity: 5, amountPerFolio: 100 })).toBeNull();
  });
});

describe('issueMoreBlocker', () => {
  it('explains why no more folios can be issued (F6)', () => {
    expect(issueMoreBlocker(certificate({ status: 'Vencido' }), NOW)).toBe(
      'No se pueden emitir más folios: el certificado está Vencido.',
    );
    expect(issueMoreBlocker(certificate({ expiresAt: '2026-12-03' }), NOW)).toBe(
      'No se pueden emitir más folios: el certificado caducó el 03/12/2026.',
    );
    expect(issueMoreBlocker(certificate({ availableFolios: 0 }), NOW)).toBe(
      'Ya no quedan folios por emitir.',
    );
    expect(issueMoreBlocker(certificate({ usedAmount: 1000 }), NOW)).toBe(
      'Ya no queda saldo para emitir folios.',
    );
    expect(issueMoreBlocker(certificate(), NOW)).toBeNull();
  });
});
