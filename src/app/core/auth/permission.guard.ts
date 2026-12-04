import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { HOME_PATH } from './auth.service';
import { Permission } from './permissions';
import { SessionStore } from './session.store';

/**
 * `canMatch` que exige al menos uno de los permisos; sin permiso redirige al inicio sin
 * descargar el chunk de la feature. Sin sesión deja pasar para que `authGuard` redirija a
 * `/login` conservando el `returnUrl` completo. El servidor sigue siendo la autoridad.
 */
export function permissionGuard(...permissions: Permission[]): CanMatchFn {
  return () => {
    const session = inject(SessionStore);
    if (!session.isAuthenticated() || session.canAny(permissions)) return true;
    return inject(Router).parseUrl(HOME_PATH);
  };
}
