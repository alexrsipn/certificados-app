import { ManagedUser, USER_ROLES, UserDraft, UserRole, UserUpdate } from './user.model';

export const DUPLICATE_EMAIL_MESSAGE = 'Ya existe un usuario registrado con ese correo.';
export const USER_NOT_FOUND_MESSAGE = 'No encontramos este usuario.';
export const LAST_ADMIN_MESSAGE = 'Debe quedar al menos un usuario ADMIN activo.';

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
  if (!isValidEmail(draft.email)) return 'Escribe un correo válido.';
  if (!isUserRole(draft.role)) return 'Selecciona un rol.';
  return null;
}

export function isValidEmail(email: string): boolean {
  return EMAIL_PATTERN.test(email.trim());
}

/**
 * Rechaza la modificación que dejaría al portal sin ningún ADMIN activo. Solo el servidor (o el
 * repositorio `local`) conoce a todos los usuarios.
 * TODO(BASE-19): política por confirmar (suposición: sin borrado y al menos un ADMIN activo).
 */
export function validateLastAdmin(
  users: readonly ManagedUser[],
  id: string,
  changes: UserUpdate,
): string | null {
  const activeAdmins = users.filter(isActiveAdmin);
  const isOnlyOne = activeAdmins.length === 1 && activeAdmins[0].id === id;
  return isOnlyOne && !isActiveAdmin(changes) ? LAST_ADMIN_MESSAGE : null;
}

function isActiveAdmin(user: Pick<ManagedUser, 'role' | 'status'>): boolean {
  return user.role === 'ADMIN' && user.status === 'Activo';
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
