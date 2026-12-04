import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { routes } from '../../app.routes';
import { AuthRepository } from '../auth/auth.repository';
import { provideTestAppConfig } from '../config/testing';
import { SessionStore } from '../auth/session.store';
import { ADMIN_USER } from '../auth/testing';
import { Breadcrumb, buildBreadcrumbs } from './breadcrumb';
import { CertificatesRepository } from '../../features/certificates/data/certificates.repository';
import { LocalUsersRepository } from '../../features/users/data/local/local-users.repository';
import { UsersRepository } from '../../features/users/data/users.repository';
import { LocalCertificatesRepository } from '../../features/certificates/data/local/local-certificates.repository';

async function crumbsAt(url: string): Promise<Breadcrumb[]> {
  TestBed.configureTestingModule({
    providers: [
      provideRouter(routes),
      provideTestAppConfig(),
      { provide: CertificatesRepository, useClass: LocalCertificatesRepository },
      { provide: UsersRepository, useClass: LocalUsersRepository },
      { provide: AuthRepository, useValue: { logout: () => of(undefined) } },
    ],
  });
  TestBed.inject(SessionStore).set(ADMIN_USER);
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  return buildBreadcrumbs(TestBed.inject(Router).routerState.snapshot.root);
}

describe('buildBreadcrumbs', () => {
  it('builds P01 without repeating the inherited crumb of empty-path children', async () => {
    expect(await crumbsAt('/certificados')).toEqual([
      { label: 'Gestión Certificados', url: '/certificados', link: false },
      { label: 'Consultar certificados', url: '/certificados', link: false },
    ]);
  });

  it('shows the certificate id on P03 and links back to the list', async () => {
    expect(await crumbsAt('/certificados/CERT-000125')).toEqual([
      { label: 'Gestión Certificados', url: '/certificados', link: false },
      { label: 'Consultar certificados', url: '/certificados', link: true },
      { label: 'CERT-000125', url: '/certificados/CERT-000125', link: false },
    ]);
  });

  it('links the certificate from P04', async () => {
    expect(await crumbsAt('/certificados/CERT-000125/folios')).toEqual([
      { label: 'Gestión Certificados', url: '/certificados', link: false },
      { label: 'Consultar certificados', url: '/certificados', link: true },
      { label: 'CERT-000125', url: '/certificados/CERT-000125', link: true },
      { label: 'Folios', url: '/certificados/CERT-000125/folios', link: false },
    ]);
  });

  it('builds P05', async () => {
    expect((await crumbsAt('/usuarios')).map((crumb) => crumb.label)).toEqual([
      'Gestión Usuarios',
      'Consultar usuarios',
    ]);
  });

  it('ignores the query string', async () => {
    const crumbs = await crumbsAt('/certificados?page=2');
    expect(crumbs.at(-1)).toEqual({
      label: 'Consultar certificados',
      url: '/certificados',
      link: false,
    });
  });
});
