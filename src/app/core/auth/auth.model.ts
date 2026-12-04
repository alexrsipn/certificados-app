import { Permission, Role } from './permissions';

/** Usuario autenticado tal como lo entrega el servidor (`GET /auth/me`). */
export interface SessionUser {
  readonly id: string;
  /** Nombre visible (perfil del sidebar, chip del topbar). */
  readonly name: string;
  readonly email: string;
  readonly role: Role;
  /** Permisos efectivos. Los calcula el servidor; el frontend no los deriva del rol. */
  readonly permissions: readonly Permission[];
}

export interface LoginCredentials {
  readonly email: string;
  readonly password: string;
  /** TODO(FE-1): duración de la sesión pendiente; el repositorio `local` lo ignora. */
  readonly rememberSession: boolean;
}
