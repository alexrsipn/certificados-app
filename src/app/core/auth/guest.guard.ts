import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { HOME_PATH } from './auth.service';
import { SessionStore } from './session.store';

/** Para `/login`: con sesión abierta manda al inicio. */
export const guestGuard: CanActivateFn = () => {
  if (!inject(SessionStore).isAuthenticated()) return true;
  return inject(Router).parseUrl(HOME_PATH);
};
