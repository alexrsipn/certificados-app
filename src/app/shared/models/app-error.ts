/** Datos técnicos opcionales de un error que viene del servidor (documento base 6.1). */
export interface AppErrorInfo {
  /** Estado HTTP; `0` si no hubo respuesta. */
  readonly status?: number;
  /** `codigo` del cuerpo de error del servidor. */
  readonly code?: string;
  /** Identificador para soporte. */
  readonly traceId?: string;
  readonly details?: readonly string[];
}

/**
 * Error de negocio con un mensaje en español listo para mostrar al usuario.
 * Los repositorios `local` lo lanzan; el interceptor HTTP (`core/http`) convierte aquí las
 * respuestas de error del servidor.
 */
export class AppError extends Error {
  override readonly name = 'AppError';

  constructor(
    message: string,
    readonly info: AppErrorInfo = {},
  ) {
    super(message);
  }
}
