import { Certificate, availableAmount, issuedFolios } from './certificate.model';
import { emptyFolioCounts } from './folio.model';

function certificate(overrides: Partial<Certificate> = {}): Certificate {
  return {
    id: 'CERT-000125',
    promotion: 'GEO Desarrollos',
    subpromotion: 'Valle Dorado',
    description: '',
    type: 'Constructora',
    expiresAt: '2099-12-31',
    validateAddress: true,
    totalAmount: 1000,
    authorizedRpts: ['Centro'],
    totalFolios: 40,
    availableFolios: 16,
    usedAmount: 0,
    folioCounts: emptyFolioCounts(),
    createdAt: '2026-12-01T10:00:00-06:00',
    createdBy: 'Ana López Ramírez',
    status: 'Activo',
    ...overrides,
  };
}

describe('issuedFolios', () => {
  it('is authorized minus available folios', () => {
    expect(issuedFolios(certificate())).toBe(24);
  });

  it('never goes negative', () => {
    expect(issuedFolios(certificate({ totalFolios: 5, availableFolios: 8 }))).toBe(0);
  });
});

describe('availableAmount', () => {
  it('is total minus used, never negative', () => {
    expect(availableAmount(certificate({ totalAmount: 1000, usedAmount: 250.5 }))).toBe(749.5);
    expect(availableAmount(certificate({ totalAmount: 100, usedAmount: 150 }))).toBe(0);
  });
});
