import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { Observable, of, throwError } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ADMIN_USER } from '../../../core/auth/testing';
import { AppError } from '../../../shared/models/app-error';
import { FORGOT_PASSWORD_MESSAGE, Login } from './login';

async function render(url = '/login', result: Observable<unknown> = of(ADMIN_USER)) {
  const login = vi.fn(() => result);
  TestBed.configureTestingModule({
    providers: [
      provideRouter([{ path: 'login', component: Login }]),
      { provide: AuthService, useValue: { login } },
    ],
  });
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl(url);
  const router = TestBed.inject(Router);
  const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
  const element = harness.routeNativeElement as HTMLElement;

  const type = (selector: string, value: string) => {
    const input = element.querySelector<HTMLInputElement>(selector)!;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  };
  const submit = async (email = 'ana@example.com', password = 'secreta') => {
    type('#email', email);
    type('#password', password);
    element.querySelector('form')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
  };
  return { harness, element, login, navigate, submit };
}

describe('Login', () => {
  it('starts without preloaded credentials', async () => {
    const { element } = await render();

    expect(element.querySelector<HTMLInputElement>('#email')!.value).toBe('');
    expect(element.querySelector<HTMLInputElement>('#password')!.value).toBe('');
  });

  it('focuses the first invalid field on submit', async () => {
    const { element, submit } = await render();
    document.body.appendChild(element);

    await submit('ana@example.com', '');

    expect(document.activeElement).toBe(element.querySelector('#password'));
    element.remove();
  });

  it('validates each field before calling the service', async () => {
    const { element, login, submit } = await render();

    await submit('no-es-correo', '');

    expect(login).not.toHaveBeenCalled();
    expect(element.querySelector('#email-error')).not.toBeNull();
    expect(element.querySelector('#password-error')).not.toBeNull();
  });

  it.each(['Correo o contraseña incorrectos.', 'Tu usuario está inactivo.'])(
    'shows the repository error "%s" (T-AUT-03, T-AUT-04)',
    async (message) => {
      const { element, navigate, submit } = await render(
        '/login',
        throwError(() => new AppError(message)),
      );

      await submit();

      expect(element.querySelector('[role="alert"]')?.textContent?.trim()).toBe(message);
      expect(navigate).not.toHaveBeenCalled();
    },
  );

  it('clears the server error when the user types again', async () => {
    const { harness, element, submit } = await render(
      '/login',
      throwError(() => new AppError('Correo o contraseña incorrectos.')),
    );
    await submit();

    const password = element.querySelector<HTMLInputElement>('#password')!;
    password.value = 'otra';
    password.dispatchEvent(new Event('input'));
    await harness.fixture.whenStable();

    expect(element.querySelector('[role="alert"]')).toBeNull();
  });

  it('goes back to the returnUrl after login', async () => {
    const { navigate, submit } = await render('/login?returnUrl=%2Fcertificados%2FCERT-000125');

    await submit();

    expect(navigate).toHaveBeenCalledWith('/certificados/CERT-000125');
  });

  it('ignores an external returnUrl', async () => {
    const { navigate, submit } = await render('/login?returnUrl=%2F%2Fmalicioso.example');

    await submit();

    expect(navigate).toHaveBeenCalledWith('/certificados');
  });

  it('toggles the password visibility and shows the help message', async () => {
    const { harness, element } = await render();
    const forgot = Array.from(element.querySelectorAll('button')).find((button) =>
      button.textContent?.includes('Olvidaste'),
    )!;

    element.querySelector<HTMLButtonElement>('[data-password-toggle]')!.click();
    forgot.click();
    await harness.fixture.whenStable();

    expect(element.querySelector<HTMLInputElement>('#password')!.type).toBe('text');
    expect(element.querySelector('[role="status"]')?.textContent).toContain(
      FORGOT_PASSWORD_MESSAGE,
    );
  });
});
