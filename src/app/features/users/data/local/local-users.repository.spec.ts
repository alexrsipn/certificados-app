import { firstValueFrom } from 'rxjs';
import { LocalUsersRepository } from './local-users.repository';

describe('LocalUsersRepository', () => {
  let repository: LocalUsersRepository;

  beforeEach(() => {
    repository = new LocalUsersRepository();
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
  });

  it('returns null for an unknown user', async () => {
    expect(await firstValueFrom(repository.getById('USR-999'))).toBeNull();
  });

  describe('create', () => {
    it('assigns the next id, trims the name and stores the email in lowercase', async () => {
      const created = await firstValueFrom(
        repository.create({
          name: '  Nuevo Usuario ',
          email: 'Nuevo.Usuario@Example.com',
          status: 'Activo',
        }),
      );
      expect(created).toEqual({
        id: 'USR-009',
        name: 'Nuevo Usuario',
        email: 'nuevo.usuario@example.com',
        status: 'Activo',
      });
      expect(await firstValueFrom(repository.getById('USR-009'))).toEqual(created);
    });

    it('rejects a duplicate email regardless of case', async () => {
      await expect(
        firstValueFrom(
          repository.create({ name: 'Otra', email: 'ANA.LOPEZ@example.com', status: 'Activo' }),
        ),
      ).rejects.toThrow('Ya existe un usuario registrado con ese correo.');
    });

    it('rejects invalid data', async () => {
      await expect(
        firstValueFrom(repository.create({ name: '', email: 'x@example.com', status: 'Activo' })),
      ).rejects.toThrow('Escribe el nombre del usuario.');
      await expect(
        firstValueFrom(repository.create({ name: 'X', email: 'no-es-correo', status: 'Activo' })),
      ).rejects.toThrow('Escribe un correo válido.');
    });
  });

  describe('update', () => {
    it('updates the user and keeps the id', async () => {
      const updated = await firstValueFrom(
        repository.update('USR-001', {
          name: 'Ana L.',
          email: 'ana.lopez@example.com',
          status: 'Inactivo',
        }),
      );
      expect(updated).toEqual({
        id: 'USR-001',
        name: 'Ana L.',
        email: 'ana.lopez@example.com',
        status: 'Inactivo',
      });
    });

    it('rejects an email used by another user but allows keeping the own one', async () => {
      await expect(
        firstValueFrom(
          repository.update('USR-001', {
            name: 'Ana',
            email: 'angel.reyes@example.com',
            status: 'Activo',
          }),
        ),
      ).rejects.toThrow('Ya existe un usuario registrado con ese correo.');
      await expect(
        firstValueFrom(
          repository.update('USR-001', {
            name: 'Ana',
            email: 'Ana.Lopez@example.com',
            status: 'Activo',
          }),
        ),
      ).resolves.toBeTruthy();
    });

    it('rejects an unknown user', async () => {
      await expect(
        firstValueFrom(
          repository.update('USR-999', { name: 'X', email: 'x@example.com', status: 'Activo' }),
        ),
      ).rejects.toThrow('No encontramos este usuario.');
    });
  });
});
