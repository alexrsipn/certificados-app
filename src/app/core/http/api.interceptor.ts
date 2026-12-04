import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { APP_CONFIG } from '../config/app-config.token';
import { toAppError } from './http-error';

/**
 * Interceptor de la API del portal:
 * - antepone `apiBaseUrl` a las URL relativas (`/certificados`, `usuarios/USR-001`); las
 *   absolutas (`https://…`, `//…`) pasan sin cambios;
 * - envía la cookie de sesión (`withCredentials`). TODO(FE-1): si el backend usa token, agregar
 *   aquí el encabezado `Authorization` y el refresh transparente (T-AUT-07);
 * - convierte los errores HTTP en `AppError` con mensaje en español;
 * - ante un 401 cierra la sesión y manda a `/login?returnUrl=…`.
 */
export const apiInterceptor: HttpInterceptorFn = (request, next) => {
  if (isAbsoluteUrl(request.url)) return next(request);

  const { apiBaseUrl } = inject(APP_CONFIG);
  const auth = inject(AuthService);
  const apiRequest = request.clone({
    url: withBaseUrl(apiBaseUrl, request.url),
    withCredentials: true,
  });

  return next(apiRequest).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) return throwError(() => error);
      if (error.status === 401) auth.expireSession();
      return throwError(() => toAppError(error));
    }),
  );
};

function isAbsoluteUrl(url: string): boolean {
  return url.startsWith('//') || /^[a-z][a-z\d+.-]*:/i.test(url);
}

function withBaseUrl(baseUrl: string, url: string): string {
  const base = baseUrl.replace(/\/+$/, '');
  if (url === base || url.startsWith(`${base}/`) || url.startsWith(`${base}?`)) return url;
  return `${base}/${url.replace(/^\/+/, '')}`;
}
