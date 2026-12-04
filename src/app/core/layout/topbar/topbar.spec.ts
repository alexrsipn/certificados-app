import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import { SessionStore } from '../../auth/session.store';
import { ADMIN_USER } from '../../auth/testing';
import { provideTestAppConfig } from '../../config/testing';
import { Topbar } from './topbar';

async function render(environmentLabel: string | null = 'QA') {
  const logout = vi.fn(() => of(undefined));
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        {
          path: 'certificados',
          data: { breadcrumb: 'Gestión Certificados' },
          children: [{ path: ':id', component: Topbar, data: { breadcrumb: 'Detalle' } }],
        },
      ]),
      provideTestAppConfig({ environmentLabel }),
      { provide: AuthService, useValue: { logout } },
    ],
  });
  TestBed.inject(SessionStore).set(ADMIN_USER);
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl('/certificados/CERT-000125');
  return { element: harness.routeNativeElement as HTMLElement, logout };
}

describe('Topbar', () => {
  it('shows the breadcrumb of the active route', async () => {
    const { element } = await render();
    const labels = Array.from(element.querySelectorAll('nav li > :first-child'), (node) =>
      node.textContent?.trim(),
    );

    expect(labels).toEqual(['Gestión Certificados', 'Detalle']);
    expect(element.querySelector('[aria-current="page"]')?.textContent).toBe('Detalle');
  });

  it('shows the environment badge when the config has a label', async () => {
    const { element } = await render('QA');

    expect(element.querySelector('[title="Ambiente QA"]')?.textContent?.trim()).toBe('QA');
  });

  it('hides the environment badge in production', async () => {
    const { element } = await render(null);

    expect(element.querySelector('[title^="Ambiente"]')).toBeNull();
  });

  it('shows the user name and initials', async () => {
    const { element } = await render();

    expect(element.textContent).toContain('Admin de Prueba');
    expect(element.textContent).toContain('AD');
  });

  it('logs out with Salir', async () => {
    const { element, logout } = await render();
    const button = Array.from(element.querySelectorAll('button')).find(
      (candidate) => candidate.textContent?.trim() === 'Salir',
    );

    button?.click();

    expect(logout).toHaveBeenCalledOnce();
  });
});
