import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import localeEsMx from '@angular/common/locales/es-MX';
import {
  ApplicationConfig,
  LOCALE_ID,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideRouter } from '@angular/router';

import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { AuthRepository } from './core/auth/auth.repository';
import { AuthService } from './core/auth/auth.service';
import { LOCAL_AUTH_ACCOUNTS, LocalAuthRepository } from './core/auth/local/local-auth.repository';
import { APP_CONFIG } from './core/config/app-config.token';
import { apiInterceptor } from './core/http/api.interceptor';
import { CertificatesRepository } from './features/certificates/data/certificates.repository';
import { LocalCertificatesRepository } from './features/certificates/data/local/local-certificates.repository';
import { LocalUsersRepository } from './features/users/data/local/local-users.repository';
import { UsersRepository } from './features/users/data/users.repository';

registerLocaleData(localeEsMx);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([apiInterceptor])),
    { provide: LOCALE_ID, useValue: 'es-MX' },
    { provide: APP_CONFIG, useValue: environment },
    // Recupera la sesión antes de la primera navegación para que los guards la lean al instante.
    provideAppInitializer(() => inject(AuthService).restore()),
    // Repositorios en memoria. Al conectar el backend, sustituir por las implementaciones `api`
    // y eliminar las carpetas `data/local`.
    { provide: CertificatesRepository, useClass: LocalCertificatesRepository },
    { provide: UsersRepository, useClass: LocalUsersRepository },
    // TODO(Fase 5): `ApiAuthRepository` según `useLocalData`.
    { provide: AuthRepository, useClass: LocalAuthRepository },
    {
      provide: LOCAL_AUTH_ACCOUNTS,
      useFactory: () => {
        const users = inject(UsersRepository) as LocalUsersRepository;
        return () => users.snapshot();
      },
    },
  ],
};
