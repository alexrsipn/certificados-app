import { ROLES, Role } from '../../../core/auth/permissions';
import { PageQuery } from '../../../core/pagination/page.model';

export const USER_STATUSES = ['Activo', 'Inactivo'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

/** Los roles del portal viven en `core/auth/permissions.ts`; aquí se conservan los nombres. */
export const USER_ROLES = ROLES;
export type UserRole = Role;

export interface ManagedUser {
  /** `USR-NNN`. Lo asigna el servidor. */
  id: string;
  name: string;
  /** Identificador de acceso. Único y en minúsculas; no se modifica después del alta. */
  email: string;
  role: UserRole;
  status: UserStatus;
  /** ISO 8601. Lo asigna el servidor. */
  createdAt: string;
  /** ISO 8601. Lo asigna el servidor en cada modificación. */
  updatedAt: string;
  /** Nombre visible de quien hizo la última modificación ("por <usuario>"). */
  updatedBy: string;
}

/**
 * Datos que captura el ADMIN en el alta (P06).
 * TODO(FE-2): contraseña inicial pendiente de definir; por ahora no hay campo.
 */
export type UserDraft = Pick<ManagedUser, 'name' | 'email' | 'role' | 'status'>;

/** Datos editables en P07. El correo es de solo lectura. */
export type UserUpdate = Pick<ManagedUser, 'name' | 'role' | 'status'>;

export interface UserQuery extends PageQuery {
  /** Busca por nombre o correo. */
  readonly search?: string;
  readonly role?: UserRole;
  readonly status?: UserStatus;
}
