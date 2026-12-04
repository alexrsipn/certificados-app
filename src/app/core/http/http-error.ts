import { HttpErrorResponse } from '@angular/common/http';
import { AppError, AppErrorInfo } from '../../shared/models/app-error';

export const NETWORK_ERROR_MESSAGE =
  'No pudimos conectar con el servidor. Revisa tu conexión e intenta de nuevo.';
export const SESSION_EXPIRED_MESSAGE = 'Tu sesión expiró. Inicia sesión de nuevo.';
export const FORBIDDEN_MESSAGE = 'No tienes permiso para realizar esta acción.';
export const NOT_FOUND_MESSAGE = 'No encontramos la información solicitada.';
export const SERVER_ERROR_MESSAGE = 'Ocurrió un error en el servidor. Intenta de nuevo más tarde.';
export const BAD_REQUEST_MESSAGE =
  'No pudimos procesar la solicitud. Revisa los datos e intenta de nuevo.';

/**
 * Cuerpo de error propuesto en el documento base 6.1.
 * TODO(Fase 5): confirmar el envoltorio con el contrato del backend.
 */
interface ServerErrorBody {
  readonly codigo?: unknown;
  readonly mensaje?: unknown;
  readonly detalles?: unknown;
  readonly traceId?: unknown;
}

/**
 * Convierte una respuesta de error HTTP en `AppError`. Usa el `mensaje` del servidor cuando
 * viene; si no, un mensaje genérico por estado. Nunca muestra otro texto crudo del servidor.
 */
export function toAppError(error: HttpErrorResponse): AppError {
  const body = isObject(error.error) ? (error.error as ServerErrorBody) : {};
  const info: AppErrorInfo = {
    status: error.status,
    ...(typeof body.codigo === 'string' && { code: body.codigo }),
    ...(typeof body.traceId === 'string' && { traceId: body.traceId }),
    ...(Array.isArray(body.detalles) && {
      details: body.detalles.filter((detail): detail is string => typeof detail === 'string'),
    }),
  };
  const message =
    typeof body.mensaje === 'string' && body.mensaje.trim()
      ? body.mensaje
      : messageForStatus(error.status);
  return new AppError(message, info);
}

function messageForStatus(status: number): string {
  if (status === 0) return NETWORK_ERROR_MESSAGE;
  if (status === 401) return SESSION_EXPIRED_MESSAGE;
  if (status === 403) return FORBIDDEN_MESSAGE;
  if (status === 404) return NOT_FOUND_MESSAGE;
  if (status >= 500) return SERVER_ERROR_MESSAGE;
  return BAD_REQUEST_MESSAGE;
}

function isObject(value: unknown): value is object {
  return typeof value === 'object' && value !== null;
}
