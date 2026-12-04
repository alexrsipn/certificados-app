import { UserDraft } from './user.model';

export const DUPLICATE_EMAIL_MESSAGE = 'Ya existe un usuario registrado con ese correo.';
export const USER_NOT_FOUND_MESSAGE = 'No encontramos este usuario.';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Valida nombre y formato de correo; devuelve el mensaje de error, o `null` si es válido.
 * La unicidad del correo solo la puede garantizar el servidor.
 */
export function validateUserDraft(draft: UserDraft): string | null {
  if (!draft.name.trim()) return 'Escribe el nombre del usuario.';
  if (!EMAIL_PATTERN.test(draft.email.trim())) return 'Escribe un correo válido.';
  return null;
}

/** Nombre sin espacios sobrantes y correo en minúsculas. */
export function normalizeUserDraft(draft: UserDraft): UserDraft {
  return {
    name: draft.name.trim(),
    email: draft.email.trim().toLowerCase(),
    status: draft.status,
  };
}
