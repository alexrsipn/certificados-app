import { Injectable } from '@angular/core';
import { Observable, defer, of } from 'rxjs';
import { Page } from '../../../../core/pagination/page.model';
import { paginate } from '../../../../core/pagination/paginate';
import { AppError } from '../../../../shared/models/app-error';
import { normalizeText } from '../../../../shared/util/text';
import { ManagedUser, UserDraft, UserQuery } from '../user.model';
import {
  DUPLICATE_EMAIL_MESSAGE,
  USER_NOT_FOUND_MESSAGE,
  normalizeUserDraft,
  validateUserDraft,
} from '../user.rules';
import { UsersRepository } from '../users.repository';
import { USERS_SEED } from './users.seed';

/**
 * Repositorio en memoria para desarrollar sin backend. El estado se reinicia al recargar y
 * nunca es fuente de verdad. Se retira al conectar la API (ver `app.config.ts`).
 */
@Injectable()
export class LocalUsersRepository extends UsersRepository {
  private users: ManagedUser[] = USERS_SEED.map((user) => ({ ...user }));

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
      this.assertValid(draft);
      const normalized = normalizeUserDraft(draft);
      this.assertEmailAvailable(normalized.email);

      const highest = this.users.reduce(
        (max, user) => Math.max(max, Number(user.id.split('-')[1]) || 0),
        0,
      );
      const created: ManagedUser = {
        ...normalized,
        id: `USR-${String(highest + 1).padStart(3, '0')}`,
      };
      this.users = [...this.users, created];
      return of({ ...created });
    });
  }

  update(id: string, draft: UserDraft): Observable<ManagedUser> {
    return defer(() => {
      if (!this.users.some((user) => user.id === id)) throw new AppError(USER_NOT_FOUND_MESSAGE);
      this.assertValid(draft);
      const normalized = normalizeUserDraft(draft);
      this.assertEmailAvailable(normalized.email, id);

      const updated: ManagedUser = { ...normalized, id };
      this.users = this.users.map((user) => (user.id === id ? updated : user));
      return of({ ...updated });
    });
  }

  private assertValid(draft: UserDraft): void {
    const error = validateUserDraft(draft);
    if (error) throw new AppError(error);
  }

  private assertEmailAvailable(email: string, excludingId?: string): void {
    const taken = this.users.some(
      (user) => user.id !== excludingId && user.email.toLowerCase() === email.toLowerCase(),
    );
    if (taken) throw new AppError(DUPLICATE_EMAIL_MESSAGE);
  }
}

function filterUsers(items: readonly ManagedUser[], query: UserQuery): ManagedUser[] {
  const search = normalizeText(query.search ?? '');
  return items.filter((user) => {
    if (query.status && user.status !== query.status) return false;
    if (!search) return true;
    return [user.name, user.email].some((field) => normalizeText(field).includes(search));
  });
}
