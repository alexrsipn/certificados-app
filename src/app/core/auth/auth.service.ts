import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, catchError, finalize, map, of, tap } from 'rxjs';
import { QueryMemory } from '../layout/query-memory';
import { LoginCredentials, SessionUser } from './auth.model';
import { AuthRepository } from './auth.repository';
import { safeReturnUrl } from './return-url';
import { SessionStore } from './session.store';

export const LOGIN_PATH = '/login';
export const HOME_PATH = '/certificados';

/** Casos de uso de la sesión. Es el único que escribe en `SessionStore`. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly repository = inject(AuthRepository);
  private readonly session = inject(SessionStore);
  private readonly router = inject(Router);
  private readonly queryMemory = inject(QueryMemory);

  login(credentials: LoginCredentials): Observable<SessionUser> {
    return this.repository.login(credentials).pipe(tap((user) => this.session.set(user)));
  }

  /** Cierra la sesión aunque el servidor falle y regresa a `/login`. */
  logout(): Observable<void> {
    return this.repository.logout().pipe(
      catchError(() => of(undefined)),
      finalize(() => {
        this.session.clear();
        this.queryMemory.clear();
        void this.router.navigateByUrl(LOGIN_PATH);
      }),
    );
  }

  /**
   * La sesión dejó de ser válida (401 del servidor). Limpia el estado y, si había sesión, manda a
   * `/login` con el destino actual como `returnUrl`. Sin sesión previa no navega: así el 401 del
   * login, el de `/auth/me` al arrancar y varios 401 simultáneos no redirigen de más.
   */
  expireSession(): void {
    const hadSession = this.session.isAuthenticated();
    this.session.clear();
    if (!hadSession) return;

    const navigation = this.router.currentNavigation();
    const current = navigation
      ? this.router.serializeUrl(navigation.extractedUrl)
      : this.router.url;
    const returnUrl = safeReturnUrl(current);
    void this.router.navigate([LOGIN_PATH], returnUrl ? { queryParams: { returnUrl } } : {});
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
