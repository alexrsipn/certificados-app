import { Observable } from 'rxjs';
import { LoginCredentials, SessionUser } from './auth.model';

/**
 * Acceso a la sesión. `LocalAuthRepository` se sustituye por una implementación `api`
 * (`/auth/login`, `/auth/logout`, `/auth/me`) en `app.config.ts` al conectar el backend.
 * Los errores de negocio se emiten como `AppError` con mensaje en español.
 * TODO(FE-1): mecanismo de sesión (cookie `HttpOnly` supuesta) pendiente del contrato.
 */
export abstract class AuthRepository {
  abstract login(credentials: LoginCredentials): Observable<SessionUser>;

  abstract logout(): Observable<void>;

  /** Sesión vigente al cargar la app; `null` si no hay. */
  abstract currentUser(): Observable<SessionUser | null>;
}
