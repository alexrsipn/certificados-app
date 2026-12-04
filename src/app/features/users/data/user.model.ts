import { PageQuery } from '../../../core/pagination/page.model';

export const USER_STATUSES = ['Activo', 'Inactivo'] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export interface ManagedUser {
  /** `USR-NNN`. Lo asigna el servidor. */
  id: string;
  name: string;
  email: string;
  status: UserStatus;
}

export type UserDraft = Omit<ManagedUser, 'id'>;

export interface UserQuery extends PageQuery {
  /** Busca por nombre o correo. */
  readonly search?: string;
  readonly status?: UserStatus;
}
