import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { AppError } from '../../../shared/models/app-error';
import { APP_CONFIG, AppConfig } from '../../config/app-config.token';
import { LoginCredentials } from '../auth.model';
import { ALL_PERMISSIONS, PERMISSIONS } from '../permissions';
import {
  INACTIVE_USER_MESSAGE,
  INVALID_CREDENTIALS_MESSAGE,
  LOCAL_AUTH_ACCOUNTS,
  LOCAL_SESSION_KEY,
  LocalAuthAccount,
  LocalAuthRepository,
} from './local-auth.repository';

const PASSWORD = 'clave-de-prueba';

const ACCOUNTS: readonly LocalAuthAccount[] = [
  {
    id: 'USR-101',
    name: 'Admin Uno',
    email: 'admin.uno@example.com',
    role: 'ADMIN',
    status: 'Activo',
  },
  {
    id: 'USR-102',
    name: 'Usuario Dos',
    email: 'usuario.dos@example.com',
    role: 'USUARIO',
    status: 'Activo',
  },
  {
    id: 'USR-103',
    name: 'Usuario Tres',
    email: 'usuario.tres@example.com',
    role: 'USUARIO',
    status: 'Inactivo',
  },
];

function credentials(email: string, password = PASSWORD): LoginCredentials {
  return { email, password, rememberSession: false };
}

function setup(config: Partial<AppConfig> = {}): LocalAuthRepository {
  TestBed.configureTestingModule({
    providers: [
      LocalAuthRepository,
      { provide: LOCAL_AUTH_ACCOUNTS, useValue: () => ACCOUNTS },
      {
        provide: APP_CONFIG,
        useValue: {
          apiBaseUrl: '/api',
          environmentLabel: 'DEV',
          useLocalData: true,
          localDevPassword: PASSWORD,
          ...config,
        } satisfies AppConfig,
      },
    ],
  });
  return TestBed.inject(LocalAuthRepository);
}

async function loginError(repository: LocalAuthRepository, value: LoginCredentials) {
  return firstValueFrom(repository.login(value)).then(
    () => {
      throw new Error('Se esperaba un error de login');
    },
    (error: unknown) => error,
  );
}

describe('LocalAuthRepository', () => {
  beforeEach(() => sessionStorage.clear());

  it('logs in an active account ignoring case and spaces in the email', async () => {
    const repository = setup();

    const user = await firstValueFrom(repository.login(credentials('  Admin.Uno@Example.COM ')));

    expect(user).toEqual({
      id: 'USR-101',
      name: 'Admin Uno',
      email: 'admin.uno@example.com',
      role: 'ADMIN',
      permissions: ALL_PERMISSIONS,
    });
    expect(sessionStorage.getItem(LOCAL_SESSION_KEY)).toBe('USR-101');
  });

  it('gives USUARIO only query and export permissions', async () => {
    const repository = setup();

    const user = await firstValueFrom(repository.login(credentials('usuario.dos@example.com')));

    expect(user.permissions).toEqual([
      PERMISSIONS.certificadosConsultar,
      PERMISSIONS.certificadosDetalle,
      PERMISSIONS.foliosConsultar,
      PERMISSIONS.foliosExportar,
    ]);
  });

  it('uses the same generic message for an unknown email and a wrong password', async () => {
    const repository = setup();

    const unknown = await loginError(repository, credentials('nadie@example.com'));
    const wrong = await loginError(repository, credentials('admin.uno@example.com', 'otra'));

    expect(unknown).toEqual(new AppError(INVALID_CREDENTIALS_MESSAGE));
    expect(wrong).toEqual(new AppError(INVALID_CREDENTIALS_MESSAGE));
    expect(sessionStorage.getItem(LOCAL_SESSION_KEY)).toBeNull();
  });

  it('rejects an inactive account', async () => {
    const repository = setup();

    const error = await loginError(repository, credentials('usuario.tres@example.com'));

    expect(error).toEqual(new AppError(INACTIVE_USER_MESSAGE));
  });

  it('rejects every account when there is no development password', async () => {
    const repository = setup({ localDevPassword: undefined });

    const error = await loginError(repository, credentials('admin.uno@example.com', ''));

    expect(error).toEqual(new AppError(INVALID_CREDENTIALS_MESSAGE));
  });

  it('restores the session from sessionStorage', async () => {
    sessionStorage.setItem(LOCAL_SESSION_KEY, 'USR-102');
    const repository = setup();

    const user = await firstValueFrom(repository.currentUser());

    expect(user?.id).toBe('USR-102');
    expect(user?.role).toBe('USUARIO');
  });

  it('drops a stored session that is unknown or inactive', async () => {
    const repository = setup();

    sessionStorage.setItem(LOCAL_SESSION_KEY, 'USR-103');
    expect(await firstValueFrom(repository.currentUser())).toBeNull();
    expect(sessionStorage.getItem(LOCAL_SESSION_KEY)).toBeNull();

    sessionStorage.setItem(LOCAL_SESSION_KEY, 'USR-999');
    expect(await firstValueFrom(repository.currentUser())).toBeNull();
  });

  it('logout clears the stored session', async () => {
    const repository = setup();
    await firstValueFrom(repository.login(credentials('admin.uno@example.com')));

    await firstValueFrom(repository.logout());

    expect(await firstValueFrom(repository.currentUser())).toBeNull();
  });
});
