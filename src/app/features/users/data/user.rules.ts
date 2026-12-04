import { USER_ROLES, UserDraft, UserRole, UserUpdate } from './user.model';

export const DUPLICATE_EMAIL_MESSAGE = 'Ya existe un usuario registrado con ese correo.';
export const USER_NOT_FOUND_MESSAGE = 'No encontramos este usuario.';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Valida nombre y rol de la modificación (P07); devuelve el mensaje de error, o `null` si es válido.
 */
export function validateUserUpdate(changes: UserUpdate): string | null {
  if (!changes.name.trim()) return 'Escribe el nombre del usuario.';
  if (!isUserRole(changes.role)) return 'Selecciona un rol.';
  return null;
}

/**
 * Valida nombre, formato de correo y rol del alta (P06); devuelve el mensaje de error, o `null`.
 * La unicidad del correo solo la puede garantizar el servidor.
 */
export function validateUserDraft(draft: UserDraft): string | null {
  if (!draft.name.trim()) return 'Escribe el nombre del usuario.';
  if (!EMAIL_PATTERN.test(draft.email.trim())) return 'Escribe un correo válido.';
  if (!isUserRole(draft.role)) return 'Selecciona un rol.';
  return null;
}

/** Nombre sin espacios sobrantes y correo en minúsculas. */
export function normalizeUserDraft(draft: UserDraft): UserDraft {
  return {
    name: draft.name.trim(),
    email: draft.email.trim().toLowerCase(),
    role: draft.role,
    status: draft.status,
  };
}

function isUserRole(value: string): value is UserRole {
  return (USER_ROLES as readonly string[]).includes(value);
}
