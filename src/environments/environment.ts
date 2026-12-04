import { AppConfig } from '../app/core/config/app-config.token';

/**
 * Producción. Sin contraseña de desarrollo: el login local queda deshabilitado.
 * TODO(Fase 5): `useLocalData: false` y repositorios `api`; el build de producción no debe
 * incluir los repositorios `local` (plan 4.4).
 */
export const environment: AppConfig = {
  apiBaseUrl: '/certificados/api/v1',
  environmentLabel: null,
  useLocalData: true,
};
