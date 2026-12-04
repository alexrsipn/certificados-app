import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { LOGIN_PATH } from './auth.service';
import { SessionStore } from './session.store';

/**
 * Sin sesión redirige a `/login?returnUrl=<url destino>`. Se usa en `canActivate` y
 * `canActivateChild` de la ruta que agrupa las pantallas autenticadas.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  if (inject(SessionStore).isAuthenticated()) return true;
  return inject(Router).createUrlTree([LOGIN_PATH], { queryParams: { returnUrl: state.url } });
};
