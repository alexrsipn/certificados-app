import { SessionUser } from './auth.model';
import { LOCAL_ROLE_PERMISSIONS } from './local/local-role-permissions';

/** Usuarios de sesión para specs. */
export const ADMIN_USER: SessionUser = {
  id: 'USR-901',
  name: 'Admin de Prueba',
  email: 'admin@example.com',
  role: 'ADMIN',
  permissions: LOCAL_ROLE_PERMISSIONS.ADMIN,
};

export const BASIC_USER: SessionUser = {
  id: 'USR-902',
  name: 'Usuario de Prueba',
  email: 'usuario@example.com',
  role: 'USUARIO',
  permissions: LOCAL_ROLE_PERMISSIONS.USUARIO,
};
