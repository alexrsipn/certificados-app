import { HttpErrorResponse } from '@angular/common/http';
import { AppError } from '../../shared/models/app-error';
import {
  BAD_REQUEST_MESSAGE,
  FORBIDDEN_MESSAGE,
  NETWORK_ERROR_MESSAGE,
  NOT_FOUND_MESSAGE,
  SERVER_ERROR_MESSAGE,
  SESSION_EXPIRED_MESSAGE,
  toAppError,
} from './http-error';

function response(status: number, error: unknown = null): HttpErrorResponse {
  return new HttpErrorResponse({ status, error, url: '/certificados/api/v1/certificados' });
}

describe('toAppError', () => {
  it('uses the server envelope message and keeps code, traceId and details', () => {
    const error = toAppError(
      response(409, {
        codigo: 'SALDO_INSUFICIENTE',
        mensaje: 'El lote excede el saldo disponible del certificado.',
        detalles: ['Disponible: $1,000.00', 42],
        traceId: 'abc-123',
      }),
    );

    expect(error).toBeInstanceOf(AppError);
    expect(error.message).toBe('El lote excede el saldo disponible del certificado.');
    expect(error.info).toEqual({
      status: 409,
      code: 'SALDO_INSUFICIENTE',
      traceId: 'abc-123',
      details: ['Disponible: $1,000.00'],
    });
  });

  it.each([
    [0, NETWORK_ERROR_MESSAGE],
    [401, SESSION_EXPIRED_MESSAGE],
    [403, FORBIDDEN_MESSAGE],
    [404, NOT_FOUND_MESSAGE],
    [400, BAD_REQUEST_MESSAGE],
    [409, BAD_REQUEST_MESSAGE],
    [500, SERVER_ERROR_MESSAGE],
    [503, SERVER_ERROR_MESSAGE],
  ])('uses a generic message for status %i without envelope', (status, message) => {
    const error = toAppError(response(status));

    expect(error.message).toBe(message);
    expect(error.info).toEqual({ status });
  });

  it('never shows raw server text outside the mensaje field', () => {
    expect(toAppError(response(500, '<html>Internal Server Error</html>')).message).toBe(
      SERVER_ERROR_MESSAGE,
    );
    expect(toAppError(response(400, { message: 'NullPointerException' })).message).toBe(
      BAD_REQUEST_MESSAGE,
    );
    expect(toAppError(response(400, { mensaje: '   ' })).message).toBe(BAD_REQUEST_MESSAGE);
  });
});
