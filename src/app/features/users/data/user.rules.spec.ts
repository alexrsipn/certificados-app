import { normalizeUserDraft, validateUserDraft } from './user.rules';

describe('validateUserDraft', () => {
  it('accepts a valid draft', () => {
    expect(
      validateUserDraft({ name: 'Ana', email: 'ana@example.com', status: 'Activo' }),
    ).toBeNull();
  });

  it('requires a name', () => {
    expect(validateUserDraft({ name: '   ', email: 'ana@example.com', status: 'Activo' })).toBe(
      'Escribe el nombre del usuario.',
    );
  });

  it.each(['', 'ana', 'ana@', 'ana@example', 'ana @example.com', '@example.com'])(
    'rejects invalid email "%s"',
    (email) => {
      expect(validateUserDraft({ name: 'Ana', email, status: 'Activo' })).toBe(
        'Escribe un correo válido.',
      );
    },
  );
});

describe('normalizeUserDraft', () => {
  it('trims the name and lowercases the email', () => {
    expect(
      normalizeUserDraft({
        name: '  Ana López ',
        email: ' Ana.Lopez@Example.COM ',
        status: 'Inactivo',
      }),
    ).toEqual({ name: 'Ana López', email: 'ana.lopez@example.com', status: 'Inactivo' });
  });
});
