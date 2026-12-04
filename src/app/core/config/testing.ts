import { Provider } from '@angular/core';
import { APP_CONFIG, AppConfig } from './app-config.token';

/** `APP_CONFIG` para specs; por omisión, el de desarrollo con la insignia "DEV". */
export function provideTestAppConfig(overrides: Partial<AppConfig> = {}): Provider {
  const config: AppConfig = {
    apiBaseUrl: '/api',
    environmentLabel: 'DEV',
    useLocalData: true,
    ...overrides,
  };
  return { provide: APP_CONFIG, useValue: config };
}
