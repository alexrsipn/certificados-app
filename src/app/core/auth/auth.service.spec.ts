import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { Observable, firstValueFrom, of, throwError } from 'rxjs';
import { AppError } from '../../shared/models/app-error';
import { LoginCredentials, SessionUser } from './auth.model';
import { AuthRepository } from './auth.repository';
import { AuthService } from './auth.service';
import { SessionStore } from './session.store';
import { ADMIN_USER } from './testing';

class FakeAuthRepository extends AuthRepository {
  loginResult: Observable<SessionUser> = of(ADMIN_USER);
  logoutResult: Observable<void> = of(undefined);
  currentResult: Observable<SessionUser | null> = of(null);

  login(_credentials: LoginCredentials): Observable<SessionUser> {
    return this.loginResult;
  }

  logout(): Observable<void> {
    return this.logoutResult;
  }

  currentUser(): Observable<SessionUser | null> {
    return this.currentResult;
  }
}

const CREDENTIALS: LoginCredentials = {
  email: 'admin@example.com',
  password: 'x',
  rememberSession: false,
};

describe('AuthService', () => {
  let repository: FakeAuthRepository;
  let service: AuthService;
  let session: SessionStore;
  let navigateByUrl: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    repository = new FakeAuthRepository();
    TestBed.configureTestingModule({
      providers: [{ provide: AuthRepository, useValue: repository }],
    });
    service = TestBed.inject(AuthService);
    session = TestBed.inject(SessionStore);
    navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
  });

  it('login stores the user', async () => {
    const user = await firstValueFrom(service.login(CREDENTIALS));

    expect(user).toBe(ADMIN_USER);
    expect(session.user()).toBe(ADMIN_USER);
  });

  it('a failed login leaves the session anonymous and forwards the AppError', async () => {
    repository.loginResult = throwError(() => new AppError('Correo o contraseña incorrectos.'));

    await expect(firstValueFrom(service.login(CREDENTIALS))).rejects.toBeInstanceOf(AppError);
    expect(session.isAuthenticated()).toBe(false);
  });

  it('logout clears the session and goes to /login, even if the server fails', async () => {
    session.set(ADMIN_USER);
    repository.logoutResult = throwError(() => new Error('red'));

    await firstValueFrom(service.logout(), { defaultValue: undefined });

    expect(session.isAuthenticated()).toBe(false);
    expect(navigateByUrl).toHaveBeenCalledWith('/login');
  });

  it('restore loads the current session', async () => {
    repository.currentResult = of(ADMIN_USER);

    await firstValueFrom(service.restore());

    expect(session.user()).toBe(ADMIN_USER);
  });

  it('restore treats an error as anonymous', async () => {
    session.set(ADMIN_USER);
    repository.currentResult = throwError(() => new Error('red'));

    await firstValueFrom(service.restore());

    expect(session.isAuthenticated()).toBe(false);
  });
});
