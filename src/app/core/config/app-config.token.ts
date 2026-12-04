import { InjectionToken } from '@angular/core';

/** Configuración por ambiente. Se provee en `app.config.ts` desde `src/environments/`. */
export interface AppConfig {
  /** Base de la API del portal (documento base 6.1). */
  readonly apiBaseUrl: string;
  /** Texto de la insignia de ambiente en el topbar (DEV, QA). `null` la oculta (PROD). */
  readonly environmentLabel: string | null;
  /** `true` mientras se usan los repositorios `local` en lugar de los `api`. */
  readonly useLocalData: boolean;
  /**
   * Contraseña única de las cuentas del repositorio `local` de auth. Solo existe en
   * `environment.development.ts`; sin ella, el login local rechaza todas las cuentas.
   */
  readonly localDevPassword?: string;
}

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');
