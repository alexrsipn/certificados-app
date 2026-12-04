import { UserDraft, UserRole } from './user.model';
import { normalizeUserDraft, validateUserDraft, validateUserUpdate } from './user.rules';

const DRAFT: UserDraft = {
  name: 'Ana',
  email: 'ana@example.com',
  role: 'USUARIO',
  status: 'Activo',
};

describe('validateUserDraft', () => {
  it('accepts a valid draft', () => {
    expect(validateUserDraft(DRAFT)).toBeNull();
    expect(validateUserDraft({ ...DRAFT, role: 'ADMIN' })).toBeNull();
  });

  it('requires a name', () => {
    expect(validateUserDraft({ ...DRAFT, name: '   ' })).toBe('Escribe el nombre del usuario.');
  });

  it.each(['', 'ana', 'ana@', 'ana@example', 'ana @example.com', '@example.com'])(
    'rejects invalid email "%s"',
    (email) => {
      expect(validateUserDraft({ ...DRAFT, email })).toBe('Escribe un correo válido.');
    },
  );

  it.each(['', 'admin', 'SUPERVISOR'])('rejects invalid role "%s"', (role) => {
    expect(validateUserDraft({ ...DRAFT, role: role as UserRole })).toBe('Selecciona un rol.');
  });
});

describe('validateUserUpdate', () => {
  it('accepts a valid update', () => {
    expect(validateUserUpdate({ name: 'Ana', role: 'ADMIN', status: 'Inactivo' })).toBeNull();
  });

  it('requires a name and a valid role', () => {
    expect(validateUserUpdate({ name: ' ', role: 'ADMIN', status: 'Activo' })).toBe(
      'Escribe el nombre del usuario.',
    );
    expect(validateUserUpdate({ name: 'Ana', role: '' as UserRole, status: 'Activo' })).toBe(
      'Selecciona un rol.',
    );
  });
});

describe('normalizeUserDraft', () => {
  it('trims the name, lowercases the email and keeps role and status', () => {
    expect(
      normalizeUserDraft({
        name: '  Ana López ',
        email: ' Ana.Lopez@Example.COM ',
        role: 'ADMIN',
        status: 'Inactivo',
      }),
    ).toEqual({
      name: 'Ana López',
      email: 'ana.lopez@example.com',
      role: 'ADMIN',
      status: 'Inactivo',
    });
  });
});
