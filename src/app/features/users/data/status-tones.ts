import { Role } from '../../../core/auth/permissions';
import { BadgeTone } from '../../../shared/ui/status-badge/status-badge';
import { UserStatus } from './user.model';

/** Tono de la insignia por estatus de usuario (P05). */
export const USER_STATUS_TONE: Readonly<Record<UserStatus, BadgeTone>> = {
  Activo: 'neutral',
  Inactivo: 'muted',
};

/** Tono de la insignia por rol (P05). */
export const ROLE_TONE: Readonly<Record<Role, BadgeTone>> = {
  ADMIN: 'strong',
  USUARIO: 'neutral',
};
