import { Certificate } from './certificate.model';
import { emptyFolioCounts } from './folio.model';
import { batchTotal, validateFolioBatch } from './folio-batch.rules';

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
  it('accepts a valid batch', () => {
    expect(validateFolioBatch(certificate(), { quantity: 5, amountPerFolio: 100 })).toBeNull();
  });

  it.each(['Inactivo', 'Vencido'] as const)('rejects %s certificates', (status) => {
    expect(validateFolioBatch(certificate({ status }), { quantity: 1, amountPerFolio: 10 })).toBe(
      'Solo se pueden emitir folios para certificados activos.',
    );
  });

  it.each([0, -1, 1.5, NaN])('rejects invalid quantity %s', (quantity) => {
    expect(validateFolioBatch(certificate(), { quantity, amountPerFolio: 10 })).toBe(
      'Indica una cantidad entera mayor a cero.',
    );
  });

  it('rejects a quantity above the available folios', () => {
    const cert = certificate({ availableFolios: 3 });
    expect(validateFolioBatch(cert, { quantity: 4, amountPerFolio: 10 })).toBe(
      'Solo quedan 3 folios disponibles.',
    );
  });

  it('uses the singular message when one folio is left', () => {
    const cert = certificate({ availableFolios: 1 });
    expect(validateFolioBatch(cert, { quantity: 2, amountPerFolio: 10 })).toBe(
      'Solo queda 1 folio disponible.',
    );
  });

  it.each([0, -5, NaN, Infinity, 0.001])('rejects invalid amount per folio %s', (amount) => {
    expect(validateFolioBatch(certificate(), { quantity: 1, amountPerFolio: amount })).toBe(
      'El monto por folio debe ser mayor a cero.',
    );
  });

  it('rejects a batch above the available balance (total − used)', () => {
    const cert = certificate({ totalAmount: 1000, usedAmount: 900 });
    expect(validateFolioBatch(cert, { quantity: 2, amountPerFolio: 60 })).toBe(
      'El monto total del lote supera el saldo disponible del certificado.',
    );
  });

  it('accepts a batch that exactly uses the remaining balance', () => {
    const cert = certificate({ totalAmount: 1000, usedAmount: 900 });
    expect(validateFolioBatch(cert, { quantity: 2, amountPerFolio: 50 })).toBeNull();
  });

  it('compares amounts without floating point drift', () => {
    const cert = certificate({ totalAmount: 0.3, usedAmount: 0 });
    expect(validateFolioBatch(cert, { quantity: 3, amountPerFolio: 0.1 })).toBeNull();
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
