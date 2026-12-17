import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { routes } from './app.routes';
import { AuthRepository } from './core/auth/auth.repository';
import { SessionUser } from './core/auth/auth.model';
import { provideTestAppConfig } from './core/config/testing';
import { SessionStore } from './core/auth/session.store';
import { ADMIN_USER, BASIC_USER } from './core/auth/testing';
import { CertificatesRepository } from './features/certificates/data/certificates.repository';
import { LocalUsersRepository } from './features/users/data/local/local-users.repository';
import { UsersRepository } from './features/users/data/users.repository';
import { LocalCertificatesRepository } from './features/certificates/data/local/local-certificates.repository';

async function navigate(url: string, user: SessionUser | null = null): Promise<string> {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      provideTestAppConfig(),
      { provide: CertificatesRepository, useClass: LocalCertificatesRepository },
      { provide: UsersRepository, useClass: LocalUsersRepository },
      { provide: AuthRepository, useValue: { logout: () => of(undefined) } },
    ],
  });
  if (user) TestBed.inject(SessionStore).set(user);
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  return TestBed.inject(Router).url;
}

describe('app routes', () => {
  it('sends an anonymous visitor to /login with returnUrl (T-AUT-06)', async () => {
    expect(await navigate('/certificados/CERT-000125')).toBe(
      '/login?returnUrl=%2Fcertificados%2FCERT-000125',
    );
  });

  it('keeps /usuarios as returnUrl for an anonymous visitor', async () => {
    expect(await navigate('/usuarios')).toBe('/login?returnUrl=%2Fusuarios');
  });

  it('redirects USUARIO away from /usuarios (T-PER-03)', async () => {
    expect(await navigate('/usuarios', BASIC_USER)).toBe('/certificados');
  });

  it('lets ADMIN open /usuarios', async () => {
    expect(await navigate('/usuarios', ADMIN_USER)).toBe('/usuarios');
  });

  it('lets USUARIO open certificate pages', async () => {
    expect(await navigate('/certificados/CERT-000125/folios', BASIC_USER)).toBe(
      '/certificados/CERT-000125/folios',
    );
  });

  it('puts the certificate id in the tab title of P03', async () => {
    await navigate('/certificados/CERT-000125', BASIC_USER);

    expect(TestBed.inject(Title).getTitle()).toBe('Certificado CERT-000125');
  });

  it('sends the root to /certificados', async () => {
    expect(await navigate('/', BASIC_USER)).toBe('/certificados');
  });

  it('sends unknown routes to /certificados', async () => {
    expect(await navigate('/no-existe', ADMIN_USER)).toBe('/certificados');
  });

  it('sends an authenticated user away from /login', async () => {
    expect(await navigate('/login', ADMIN_USER)).toBe('/certificados');
  });
});
