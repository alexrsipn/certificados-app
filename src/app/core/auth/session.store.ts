import { Injectable, computed, signal } from '@angular/core';
import { SessionUser } from './auth.model';
import { Permission } from './permissions';

/**
 * Estado de la sesión en memoria. No persiste nada: la persistencia es del servidor
 * (TODO(FE-1)) o, en desarrollo, del repositorio `local`. Solo `AuthService` lo modifica.
 */
@Injectable({ providedIn: 'root' })
export class SessionStore {
  private readonly current = signal<SessionUser | null>(null);

  readonly user = this.current.asReadonly();
  readonly isAuthenticated = computed(() => this.current() !== null);
  readonly role = computed(() => this.current()?.role ?? null);
  readonly permissions = computed(() => new Set<Permission>(this.current()?.permissions ?? []));

  can(permission: Permission): boolean {
    return this.permissions().has(permission);
  }

  /** `true` si tiene al menos uno de los permisos. */
  canAny(permissions: readonly Permission[]): boolean {
    const granted = this.permissions();
    return permissions.some((permission) => granted.has(permission));
  }

  set(user: SessionUser): void {
    this.current.set(user);
  }

  clear(): void {
    this.current.set(null);
  }
}
