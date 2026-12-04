import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';

import { routes } from './app.routes';
import { CertificatesRepository } from './features/certificates/data/certificates.repository';
import { LocalCertificatesRepository } from './features/certificates/data/local/local-certificates.repository';
import { LocalUsersRepository } from './features/users/data/local/local-users.repository';
import { UsersRepository } from './features/users/data/users.repository';

registerLocaleData(localeEsMx);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    { provide: LOCALE_ID, useValue: 'es-MX' },
    // Repositorios en memoria. Al conectar el backend, sustituir por las implementaciones `api`
    // y eliminar las carpetas `data/local`.
    { provide: CertificatesRepository, useClass: LocalCertificatesRepository },
    { provide: UsersRepository, useClass: LocalUsersRepository },
  ],
};
