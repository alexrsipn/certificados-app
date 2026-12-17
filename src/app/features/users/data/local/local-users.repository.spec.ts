import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { SessionStore } from '../../../../core/auth/session.store';
import { ADMIN_USER } from '../../../../core/auth/testing';
import { UserDraft } from '../user.model';
import { LOCAL_ACTOR, LocalUsersRepository } from './local-users.repository';

const NOW = new Date('2026-12-07T15:30:00.000Z');

const DRAFT: UserDraft = {
  name: '  Nuevo Usuario ',
  email: 'Nuevo.Usuario@Example.com',
  role: 'USUARIO',
  status: 'Activo',
};

describe('LocalUsersRepository', () => {
  let repository: LocalUsersRepository;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    TestBed.configureTestingModule({ providers: [LocalUsersRepository] });
    repository = TestBed.inject(LocalUsersRepository);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe('list', () => {
    it('paginates and reports the total', async () => {
      const page = await firstValueFrom(repository.list({ page: 2, pageSize: 3 }));
      expect(page.total).toBe(8);
      expect(page.items.map((user) => user.id)).toEqual(['USR-004', 'USR-005', 'USR-006']);
    });

    it('searches by name or email ignoring case and accents', async () => {
      const byName = await firstValueFrom(
        repository.list({ page: 1, pageSize: 10, search: 'angel' }),
      );
      const byEmail = await firstValueFrom(
        repository.list({ page: 1, pageSize: 10, search: 'GABRIEL.MENDOZA@' }),
      );
      expect(byName.items.map((user) => user.id)).toEqual(['USR-002']);
      expect(byEmail.items.map((user) => user.id)).toEqual(['USR-005']);
    });

    it('filters by status and combines it with the search', async () => {
      const inactive = await firstValueFrom(
        repository.list({ page: 1, pageSize: 10, status: 'Inactivo' }),
      );
      const combined = await firstValueFrom(
        repository.list({ page: 1, pageSize: 10, status: 'Inactivo', search: 'camila' }),
      );
      expect(inactive.total).toBe(2);
      expect(combined.items.map((user) => user.id)).toEqual(['USR-008']);
    });

    it('filters by role and combines it with the status', async () => {
      const admins = await firstValueFrom(
        repository.list({ page: 1, pageSize: 10, role: 'ADMIN' }),
      );
      const activeUsers = await firstValueFrom(
        repository.list({ page: 1, pageSize: 10, role: 'USUARIO', status: 'Activo' }),
      );
      expect(admins.items.map((user) => user.id)).toEqual([
        'USR-001',
        'USR-002',
        'USR-007',
        'USR-008',
      ]);
      expect(activeUsers.items.map((user) => user.id)).toEqual(['USR-003', 'USR-004', 'USR-006']);
    });
  });

  it('returns null for an unknown user', async () => {
    expect(await firstValueFrom(repository.getById('USR-999'))).toBeNull();
  });

  describe('create', () => {
    it('assigns the next id, normalizes the data and records the audit fields', async () => {
      const created = await firstValueFrom(repository.create(DRAFT));
      expect(created).toEqual({
        id: 'USR-009',
        name: 'Nuevo Usuario',
        email: 'nuevo.usuario@example.com',
        role: 'USUARIO',
        status: 'Activo',
        createdAt: NOW.toISOString(),
        updatedAt: NOW.toISOString(),
        updatedBy: LOCAL_ACTOR,
      });
      expect(await firstValueFrom(repository.getById('USR-009'))).toEqual(created);
    });

    it('rejects a duplicate email regardless of case', async () => {
      await expect(
        firstValueFrom(repository.create({ ...DRAFT, email: 'ANA.LOPEZ@example.com' })),
      ).rejects.toThrow('Ya existe un usuario registrado con ese correo.');
    });

    it('rejects invalid data', async () => {
      await expect(firstValueFrom(repository.create({ ...DRAFT, name: '' }))).rejects.toThrow(
        'Escribe el nombre del usuario.',
      );
      await expect(
        firstValueFrom(repository.create({ ...DRAFT, email: 'no-es-correo' })),
      ).rejects.toThrow('Escribe un correo válido.');
    });
  });

  describe('update', () => {
    it('records the session user as the author (T-USR-08)', async () => {
      TestBed.inject(SessionStore).set(ADMIN_USER);
      const updated = await firstValueFrom(
        repository.update('USR-003', { name: 'M', role: 'USUARIO', status: 'Activo' }),
      );
      expect(updated.updatedBy).toBe(ADMIN_USER.name);
    });

    it('keeps at least one active ADMIN (T-USR-07)', async () => {
      const inactive = { name: 'X', role: 'ADMIN', status: 'Inactivo' } as const;
      await firstValueFrom(repository.update('USR-001', inactive));
      await firstValueFrom(repository.update('USR-002', inactive));
      await expect(firstValueFrom(repository.update('USR-007', inactive))).rejects.toThrow(
        'Debe quedar al menos un usuario ADMIN activo.',
      );
      await expect(
        firstValueFrom(
          repository.update('USR-007', { name: 'X', role: 'USUARIO', status: 'Activo' }),
        ),
      ).rejects.toThrow('Debe quedar al menos un usuario ADMIN activo.');
    });

    it('changes name, role and status and records who modified it', async () => {
      const before = await firstValueFrom(repository.getById('USR-003'));
      const updated = await firstValueFrom(
        repository.update('USR-003', { name: ' Mariana T. ', role: 'ADMIN', status: 'Inactivo' }),
      );
      expect(updated).toEqual({
        ...before,
        name: 'Mariana T.',
        role: 'ADMIN',
        status: 'Inactivo',
        updatedAt: NOW.toISOString(),
        updatedBy: LOCAL_ACTOR,
      });
    });

    it('keeps the email and the creation date', async () => {
      const updated = await firstValueFrom(
        repository.update('USR-001', { name: 'Ana L.', role: 'ADMIN', status: 'Activo' }),
      );
      expect(updated.email).toBe('ana.lopez@example.com');
      expect(updated.createdAt).toBe('2026-09-01T09:00:00-06:00');
    });

    it('rejects invalid data', async () => {
      await expect(
        firstValueFrom(repository.update('USR-001', { name: '', role: 'ADMIN', status: 'Activo' })),
      ).rejects.toThrow('Escribe el nombre del usuario.');
    });

    it('rejects an unknown user', async () => {
      await expect(
        firstValueFrom(
          repository.update('USR-999', { name: 'X', role: 'USUARIO', status: 'Activo' }),
        ),
      ).rejects.toThrow('No encontramos este usuario.');
    });
  });
});
