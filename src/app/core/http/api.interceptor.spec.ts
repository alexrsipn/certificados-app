import { HttpClient, HttpRequest, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, throwError } from 'rxjs';
import { AppError } from '../../shared/models/app-error';
import { AuthService } from '../auth/auth.service';
import { APP_CONFIG, AppConfig } from '../config/app-config.token';
import { apiInterceptor } from './api.interceptor';
import { SESSION_EXPIRED_MESSAGE } from './http-error';

const CONFIG: AppConfig = {
  apiBaseUrl: '/certificados/api/v1/',
  environmentLabel: 'DEV',
  useLocalData: false,
};

describe('apiInterceptor', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let expireSession: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    expireSession = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiInterceptor])),
        provideHttpClientTesting(),
        { provide: APP_CONFIG, useValue: CONFIG },
        { provide: AuthService, useValue: { expireSession } },
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controller.verify());

  async function failWith(status: number, body: object | null = null): Promise<unknown> {
    const result = firstValueFrom(http.get('/certificados')).catch((error: unknown) => error);
    controller
      .expectOne('/certificados/api/v1/certificados')
      .flush(body, { status, statusText: 'Error' });
    return result;
  }

  it('prefixes relative URLs with the API base and sends credentials', () => {
    http.get('/certificados', { params: { page: 1 } }).subscribe();
    http.get('usuarios/USR-001').subscribe();

    const list = controller.expectOne('/certificados/api/v1/certificados?page=1');
    const detail = controller.expectOne('/certificados/api/v1/usuarios/USR-001');
    expect(list.request.withCredentials).toBe(true);
    expect(detail.request.withCredentials).toBe(true);
    list.flush([]);
    detail.flush({});
  });

  it('does not prefix a URL that already starts with the API base', () => {
    http.get('/certificados/api/v1/auth/me').subscribe();

    controller.expectOne('/certificados/api/v1/auth/me').flush(null);
  });

  it('leaves absolute URLs untouched and without credentials', () => {
    http.get('https://cdn.example.com/logo.svg').subscribe();
    http.get('//cdn.example.com/font.woff2').subscribe();

    const absolute = controller.expectOne('https://cdn.example.com/logo.svg');
    const protocolRelative = controller.expectOne('//cdn.example.com/font.woff2');
    expect(absolute.request.withCredentials).toBe(false);
    expect(protocolRelative.request.withCredentials).toBe(false);
    absolute.flush('');
    protocolRelative.flush('');
  });

  it('turns a server error into an AppError with its message', async () => {
    const error = await failWith(409, {
      codigo: 'SALDO_INSUFICIENTE',
      mensaje: 'El lote excede el saldo disponible.',
    });

    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).message).toBe('El lote excede el saldo disponible.');
    expect((error as AppError).info.code).toBe('SALDO_INSUFICIENTE');
    expect(expireSession).not.toHaveBeenCalled();
  });

  it('expires the session on 401 and still emits an AppError', async () => {
    const error = await failWith(401);

    expect(expireSession).toHaveBeenCalledOnce();
    expect(error).toEqual(new AppError(SESSION_EXPIRED_MESSAGE, { status: 401 }));
  });

  it('turns a network failure into an AppError with status 0', async () => {
    const result = firstValueFrom(http.get('/certificados')).catch((error: unknown) => error);
    controller.expectOne('/certificados/api/v1/certificados').error(new ProgressEvent('error'));

    const error = await result;

    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).info.status).toBe(0);
  });

  it('lets non-HTTP errors through unchanged', async () => {
    const failure = new Error('fallo inesperado');
    const request = new HttpRequest('GET', '/certificados');

    const error = await TestBed.runInInjectionContext(() =>
      firstValueFrom(apiInterceptor(request, () => throwError(() => failure))),
    ).catch((caught: unknown) => caught);

    expect(error).toBe(failure);
    expect(expireSession).not.toHaveBeenCalled();
  });
});
