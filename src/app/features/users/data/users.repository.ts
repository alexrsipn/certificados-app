import { Observable } from 'rxjs';
import { Page } from '../../../core/pagination/page.model';
import { ManagedUser, UserDraft, UserQuery, UserUpdate } from './user.model';

/**
 * Acceso a datos de usuarios. Se sustituye `LocalUsersRepository` por una implementación `api`
 * en `app.config.ts` al conectar el backend. Los IDs, la unicidad del correo y los datos de
 * auditoría (`createdAt`, `updatedAt`, `updatedBy`) son autoridad del servidor. Los errores de
 * negocio se emiten como `AppError` con mensaje en español.
 */
export abstract class UsersRepository {
  abstract list(query: UserQuery): Observable<Page<ManagedUser>>;

  /** `null` si el usuario no existe. */
  abstract getById(id: string): Observable<ManagedUser | null>;

  abstract create(draft: UserDraft): Observable<ManagedUser>;

  /** Modifica nombre, rol y estatus. El correo no cambia. */
  abstract update(id: string, changes: UserUpdate): Observable<ManagedUser>;
}
