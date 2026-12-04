import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, tap } from 'rxjs';
import { LoginCredentials, SessionUser } from './auth.model';
import { AuthRepository } from './auth.repository';
import { SessionStore } from './session.store';

export const LOGIN_PATH = '/login';
export const HOME_PATH = '/certificados';

/** Casos de uso de la sesión. Es el único que escribe en `SessionStore`. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly repository = inject(AuthRepository);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);

  login(credentials: LoginCredentials): Observable<SessionUser> {
    return this.repository.login(credentials).pipe(tap((user) => this.session.set(user)));
  }

  /** Cierra la sesión aunque el servidor falle y regresa a `/login`. */
  logout(): Observable<void> {
    return this.repository.logout().pipe(
      catchError(() => of(undefined)),
      finalize(() => {
        this.session.clear();
        void this.router.navigateByUrl(LOGIN_PATH);
      }),
    );
  }

  /** Recupera la sesión al arrancar (`provideAppInitializer`). Un error se trata como anónimo. */
  restore(): Observable<void> {
    return this.repository.currentUser().pipe(
      catchError(() => of(null)),
      tap((user) => (user ? this.session.set(user) : this.session.clear())),
      map(() => undefined),
    );
  }
}
