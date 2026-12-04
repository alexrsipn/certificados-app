/**
 * Error de negocio con un mensaje en español listo para mostrar al usuario.
 * Los repositorios `local` lo lanzan; los `api` mapearán aquí las respuestas de error del servidor.
 */
export class AppError extends Error {
  override readonly name = 'AppError';
}
