import { AppConfig } from '../app/core/config/app-config.token';

/** Desarrollo (`ng serve`, `ng test`). Datos locales ficticios. */
export const environment: AppConfig = {
  apiBaseUrl: '/certificados/api/v1',
  environmentLabel: 'DEV',
  useLocalData: true,
  localDevPassword: 'desarrollo',
};
