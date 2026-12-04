import { registerLocaleData } from '@angular/common';
import localeEsMx from '@angular/common/locales/es-MX';
import { LOCALE_ID, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { firstValueFrom } from 'rxjs';
import { AuthRepository } from '../../../../core/auth/auth.repository';
import { AuthService } from '../../../../core/auth/auth.service';
import {
  INACTIVE_USER_MESSAGE,
  LOCAL_AUTH_ACCOUNTS,
  LocalAuthRepository,
} from '../../../../core/auth/local/local-auth.repository';
import { SessionStore } from '../../../../core/auth/session.store';
import { APP_CONFIG } from '../../../../core/config/app-config.token';
import { UserFormModal } from '../../components/user-form-modal/user-form-modal';
import { LocalUsersRepository } from '../../data/local/local-users.repository';
import { UserUpdate } from '../../data/user.model';
import { UsersRepository } from '../../data/users.repository';
import { UserList } from './user-list';

registerLocaleData(localeEsMx);

const PASSWORD = 'clave-de-prueba';
const credentials = (email: string) => ({ email, password: PASSWORD, rememberSession: false });

async function render(url = '/usuarios') {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        { path: 'usuarios', component: UserList },
        { path: 'certificados', children: [] },
        { path: 'login', children: [] },
      ]),
      { provide: LOCALE_ID, useValue: 'es-MX' },
      {
        provide: APP_CONFIG,
        useValue: {
          apiBaseUrl: '/api',
          environmentLabel: null,
          useLocalData: true,
          localDevPassword: PASSWORD,
        },
      },
      { provide: UsersRepository, useClass: LocalUsersRepository },
      { provide: AuthRepository, useClass: LocalAuthRepository },
      {
        provide: LOCAL_AUTH_ACCOUNTS,
        useFactory: () => {
          const users = inject(UsersRepository) as LocalUsersRepository;
          return () => users.snapshot();
        },
      },
    ],
  });
  sessionStorage.clear();
  const auth = TestBed.inject(AuthService);
  await firstValueFrom(auth.login(credentials('ana.lopez@example.com')));
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  await harness.fixture.whenStable();
  const element = harness.routeNativeElement as HTMLElement;
  const names = () =>
    Array.from(element.querySelectorAll('[data-name]'), (item) => item.textContent?.trim());

  /** Abre P07 desde la fila, guarda con el repositorio y avisa como lo hace el modal. */
  const modify = async (name: string, changes: UserUpdate) => {
    element.querySelector<HTMLButtonElement>(`[aria-label="Modificar a ${name}"]`)!.click();
    await harness.fixture.whenStable();
    const modal = harness.fixture.debugElement.query(By.directive(UserFormModal))
      .componentInstance as UserFormModal;
    const saved = await firstValueFrom(
      TestBed.inject(UsersRepository).update(modal.user()!.id, changes),
    );
    modal.saved.emit(saved);
    await harness.fixture.whenStable();
  };
  return {
    harness,
    element,
    names,
    modify,
    auth,
    router: TestBed.inject(Router),
    session: TestBed.inject(SessionStore),
  };
}

describe('UserList (P05)', () => {
  it('shows the users filtered by the URL with role and last modification', async () => {
    const { element, names } = await render('/usuarios?role=USUARIO&status=Inactivo');

    expect(names()).toEqual(['Gabriel Mendoza Cruz']);
    expect(element.textContent).toContain('20/11/2026');
  });

  it('offers to clear the filters when nothing matches', async () => {
    const { element, harness, router } = await render('/usuarios?search=zzz');
    expect(element.textContent).toContain('No encontramos usuarios');

    Array.from(element.querySelectorAll('button'))
      .find((button) => button.textContent?.includes('Limpiar filtros'))!
      .click();
    await harness.fixture.whenStable();

    expect(router.url).toBe('/usuarios');
  });

  it('blocks the login of a user set to Inactivo (T-USR-05)', async () => {
    const { modify, auth } = await render();

    await modify('Mariana Torres Vega', {
      name: 'Mariana Torres Vega',
      role: 'USUARIO',
      status: 'Inactivo',
    });
    await firstValueFrom(auth.logout());

    await expect(
      firstValueFrom(auth.login(credentials('mariana.torres@example.com'))),
    ).rejects.toThrow(INACTIVE_USER_MESSAGE);
  });

  it('sends an ADMIN who drops their own role to the home page', async () => {
    const { modify, router, session } = await render();

    await modify('Ana López Ramírez', {
      name: 'Ana López Ramírez',
      role: 'USUARIO',
      status: 'Activo',
    });

    expect(session.role()).toBe('USUARIO');
    expect(router.url).toBe('/certificados');
  });

  it('signs out an ADMIN who deactivates themselves', async () => {
    const { modify, router, session } = await render();

    await modify('Ana López Ramírez', {
      name: 'Ana López Ramírez',
      role: 'ADMIN',
      status: 'Inactivo',
    });

    expect(session.isAuthenticated()).toBe(false);
    expect(router.url).toBe('/login');
  });

  it('shows the new user on the last page, without filters, tagged "Nuevo"', async () => {
    const { harness, element, router } = await render('/usuarios?role=ADMIN');
    element.querySelector<HTMLButtonElement>('app-page-header button')!.click();
    await harness.fixture.whenStable();
    const modal = harness.fixture.debugElement.query(By.directive(UserFormModal))
      .componentInstance as UserFormModal;
    const users = TestBed.inject(UsersRepository);
    for (const index of [1, 2, 3]) {
      const created = await firstValueFrom(
        users.create({
          name: `Persona ${index}`,
          email: `persona.${index}@example.com`,
          role: 'USUARIO',
          status: 'Activo',
        }),
      );
      if (index === 3) modal.saved.emit(created);
    }
    await harness.fixture.whenStable();

    expect(router.url).toBe('/usuarios?page=2');
    expect(element.querySelector('[data-new]')?.closest('td')?.textContent).toContain('Persona 3');
  });
});
