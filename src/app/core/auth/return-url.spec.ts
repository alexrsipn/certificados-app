import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('accepts internal paths with query params', () => {
    expect(safeReturnUrl('/certificados/CERT-000125/folios?page=2')).toBe(
      '/certificados/CERT-000125/folios?page=2',
    );
  });

  it.each([
    null,
    undefined,
    '',
    'certificados',
    '//evil.example.com',
    '/\\evil.example.com',
    'https://evil.example.com',
  ])('rejects %s', (value) => {
    expect(safeReturnUrl(value)).toBeNull();
  });
});
