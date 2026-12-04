import { Injectable, InjectionToken, inject } from '@angular/core';
import { Observable, defer, of } from 'rxjs';
import { AppError } from '../../../shared/models/app-error';
import { APP_CONFIG } from '../../config/app-config.token';
import { LoginCredentials, SessionUser } from '../auth.model';
import { AuthRepository } from '../auth.repository';
import { Role } from '../permissions';
import { LOCAL_ROLE_PERMISSIONS } from './local-role-permissions';

/** Cuenta que acepta el login local. Coincide con la forma de los usuarios del seed. */
export interface LocalAuthAccount {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly role: Role;
  readonly status: 'Activo' | 'Inactivo';
}

/**
 * Cuentas del login local. Se proveen en `app.config.ts` (seed de usuarios) para que `core`
 * no dependa de `features`. Es una función para leer el estado actual (altas e inactivaciones).
 */
export const LOCAL_AUTH_ACCOUNTS = new InjectionToken<() => readonly LocalAuthAccount[]>(
  'LOCAL_AUTH_ACCOUNTS',
);

/** Mismo mensaje para correo inexistente y contraseña incorrecta: no revela si la cuenta existe. */
export const INVALID_CREDENTIALS_MESSAGE = 'Correo o contraseña incorrectos.';
export const INACTIVE_USER_MESSAGE = 'Tu usuario está inactivo. Contacta al administrador.';

export const LOCAL_SESSION_KEY = 'aitlas.local-session';

/**
 * Login en memoria para desarrollar sin backend. Guarda solo el ID de la cuenta en
 * `sessionStorage` para que la sesión sobreviva a recargar. Se retira al conectar la API.
 */
@Injectable()
export class LocalAuthRepository extends AuthRepository {
  private readonly accounts = inject(LOCAL_AUTH_ACCOUNTS);
  private readonly password = inject(APP_CONFIG).localDevPassword;

  login(credentials: LoginCredentials): Observable<SessionUser> {
    return defer(() => {
      const email = credentials.email.trim().toLowerCase();
      const account = this.accounts().find((candidate) => candidate.email.toLowerCase() === email);
      if (!account || !this.password || credentials.password !== this.password) {
        throw new AppError(INVALID_CREDENTIALS_MESSAGE);
      }
      if (account.status !== 'Activo') throw new AppError(INACTIVE_USER_MESSAGE);
      sessionStorage.setItem(LOCAL_SESSION_KEY, account.id);
      return of(toSessionUser(account));
    });
  }

  logout(): Observable<void> {
    return defer(() => {
      sessionStorage.removeItem(LOCAL_SESSION_KEY);
      return of(undefined);
    });
  }

  currentUser(): Observable<SessionUser | null> {
    return defer(() => {
      const id = sessionStorage.getItem(LOCAL_SESSION_KEY);
      const account = this.accounts().find((candidate) => candidate.id === id);
      if (!account || account.status !== 'Activo') {
        sessionStorage.removeItem(LOCAL_SESSION_KEY);
        return of(null);
      }
      return of(toSessionUser(account));
    });
  }
}

function toSessionUser(account: LocalAuthAccount): SessionUser {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    role: account.role,
    permissions: [...LOCAL_ROLE_PERMISSIONS[account.role]],
  };
}
