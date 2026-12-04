import { ALL_PERMISSIONS, PERMISSIONS, Permission, Role } from '../permissions';

/**
 * Permisos por rol para el repositorio `local` (plan 4.3). Temporal: con el backend, los
 * permisos llegan en la sesión y este archivo se elimina.
 */
export const LOCAL_ROLE_PERMISSIONS: Readonly<Record<Role, readonly Permission[]>> = {
  ADMIN: ALL_PERMISSIONS,
  USUARIO: [
    PERMISSIONS.certificadosConsultar,
    PERMISSIONS.certificadosDetalle,
    PERMISSIONS.foliosConsultar,
    PERMISSIONS.foliosExportar,
  ],
};
