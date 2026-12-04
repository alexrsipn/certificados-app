import { Injectable, inject } from '@angular/core';
import { Observable, defer, of } from 'rxjs';
import { SessionStore } from '../../../../core/auth/session.store';
import { Page } from '../../../../core/pagination/page.model';
import { paginate } from '../../../../core/pagination/paginate';
import { AppError } from '../../../../shared/models/app-error';
import { normalizeText } from '../../../../shared/util/text';
import { ManagedUser, UserDraft, UserQuery, UserUpdate } from '../user.model';
import {
  DUPLICATE_EMAIL_MESSAGE,
  USER_NOT_FOUND_MESSAGE,
  normalizeUserDraft,
  validateLastAdmin,
  validateUserDraft,
  validateUserUpdate,
} from '../user.rules';
import { UsersRepository } from '../users.repository';
import { USERS_SEED } from './users.seed';

/** Autor de los cambios cuando no hay sesión. Con la API, el autor lo pone el servidor. */
export const LOCAL_ACTOR = 'Usuario local';

/**
 * Repositorio en memoria para desarrollar sin backend. El estado se reinicia al recargar y
 * nunca es fuente de verdad. Se retira al conectar la API (ver `app.config.ts`).
 */
@Injectable()
export class LocalUsersRepository extends UsersRepository {
  private readonly session = inject(SessionStore);
  private users: ManagedUser[] = USERS_SEED.map((user) => ({ ...user }));

  /** Usuarios actuales, para que el login local vea las altas y los cambios de estatus. */
  snapshot(): readonly ManagedUser[] {
    return this.users;
  }

  list(query: UserQuery): Observable<Page<ManagedUser>> {
    return defer(() => {
      const page = paginate(filterUsers(this.users, query), query);
      return of({ ...page, items: page.items.map((user) => ({ ...user })) });
    });
  }

  getById(id: string): Observable<ManagedUser | null> {
    return defer(() => {
      const found = this.users.find((user) => user.id === id);
      return of(found ? { ...found } : null);
    });
  }

  create(draft: UserDraft): Observable<ManagedUser> {
    return defer(() => {
      const error = validateUserDraft(draft);
      if (error) throw new AppError(error);
      const normalized = normalizeUserDraft(draft);
      this.assertEmailAvailable(normalized.email);

      const highest = this.users.reduce(
        (max, user) => Math.max(max, Number(user.id.split('-')[1]) || 0),
        0,
      );
      const now = new Date().toISOString();
      const created: ManagedUser = {
        ...normalized,
        id: `USR-${String(highest + 1).padStart(3, '0')}`,
        createdAt: now,
        updatedAt: now,
        updatedBy: this.actor(),
      };
      this.users = [...this.users, created];
      return of({ ...created });
    });
  }

  update(id: string, changes: UserUpdate): Observable<ManagedUser> {
    return defer(() => {
      const current = this.users.find((user) => user.id === id);
      if (!current) throw new AppError(USER_NOT_FOUND_MESSAGE);
      const error = validateUserUpdate(changes) ?? validateLastAdmin(this.users, id, changes);
      if (error) throw new AppError(error);

      const updated: ManagedUser = {
        ...current,
        name: changes.name.trim(),
        role: changes.role,
        status: changes.status,
        updatedAt: new Date().toISOString(),
        updatedBy: this.actor(),
      };
      this.users = this.users.map((user) => (user.id === id ? updated : user));
      return of({ ...updated });
    });
  }

  private actor(): string {
    return this.session.user()?.name ?? LOCAL_ACTOR;
  }

  private assertEmailAvailable(email: string): void {
    const taken = this.users.some((user) => user.email.toLowerCase() === email.toLowerCase());
    if (taken) throw new AppError(DUPLICATE_EMAIL_MESSAGE);
  }
}

function filterUsers(items: readonly ManagedUser[], query: UserQuery): ManagedUser[] {
  const search = normalizeText(query.search ?? '');
  return items.filter((user) => {
    if (query.role && user.role !== query.role) return false;
    if (query.status && user.status !== query.status) return false;
    if (!search) return true;
    return [user.name, user.email].some((field) => normalizeText(field).includes(search));
  });
}
