import { CertificateDraft } from './certificate.model';
import {
  hasAtMostTwoDecimals,
  parseRpts,
  resolveInitialStatus,
  validateCertificateDraft,
} from './certificate.rules';

const VALID_DRAFT: CertificateDraft = {
  promotion: 'ARA',
  subpromotion: 'Los Olivos',
  description: 'Descripción',
  type: 'Retail',
  expiresAt: '2099-01-01',
  validateAddress: true,
  totalAmount: 1000,
  authorizedRpts: ['Centro'],
  totalFolios: 10,
};

describe('parseRpts', () => {
  it('splits by comma, trims and drops empty values', () => {
    expect(parseRpts(' Centro, Norte ,, Nacional ,')).toEqual(['Centro', 'Norte', 'Nacional']);
  });

  it('drops duplicates ignoring case and keeps the first spelling (T-CER-08)', () => {
    expect(parseRpts('Centro, norte, CENTRO , Norte')).toEqual(['Centro', 'norte']);
  });

  it('returns an empty list for blank input', () => {
    expect(parseRpts('  ')).toEqual([]);
  });
});

describe('resolveInitialStatus', () => {
  it('is Vencido when the expiry date is in the past', () => {
    expect(resolveInitialStatus('2026-12-02', '2026-12-03')).toBe('Vencido');
  });

  it('is Activo when it expires today or later', () => {
    expect(resolveInitialStatus('2026-12-03', '2026-12-03')).toBe('Activo');
    expect(resolveInitialStatus('2027-01-01', '2026-12-03')).toBe('Activo');
  });
});

describe('hasAtMostTwoDecimals', () => {
  it('detects a third decimal', () => {
    expect(hasAtMostTwoDecimals(1500.5)).toBe(true);
    expect(hasAtMostTwoDecimals(10.005)).toBe(false);
  });
});

describe('validateCertificateDraft', () => {
  it('accepts a valid draft', () => {
    expect(validateCertificateDraft(VALID_DRAFT)).toBeNull();
  });

  it.each([
    ['promotion', { promotion: '  ' }],
    ['subpromotion', { subpromotion: '' }],
    ['type', { type: '' }],
    ['expiresAt', { expiresAt: '' }],
    ['description', { description: '   ' }],
    ['totalAmount', { totalAmount: 0 }],
    ['totalAmount NaN', { totalAmount: NaN }],
    ['totalFolios', { totalFolios: 0 }],
    ['totalFolios decimal', { totalFolios: 2.5 }],
    ['authorizedRpts', { authorizedRpts: [] }],
  ])('rejects an invalid %s', (_field, override) => {
    expect(validateCertificateDraft({ ...VALID_DRAFT, ...override })).toBe(
      'Revisa los campos obligatorios. El monto, los folios y los RPT deben ser válidos.',
    );
  });

  it.each(['2026-12-02', '2026-12-03'])('rejects an expiry date not in the future: %s', (date) => {
    expect(validateCertificateDraft({ ...VALID_DRAFT, expiresAt: date }, '2026-12-03')).toBe(
      'La fecha de caducidad debe ser posterior a hoy.',
    );
  });

  it('rejects a description over 500 characters', () => {
    const draft = { ...VALID_DRAFT, description: 'a'.repeat(501) };
    expect(validateCertificateDraft(draft)).toBe('La descripción no puede exceder 500 caracteres.');
  });
});
