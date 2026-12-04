/**
 * Claves de permiso del portal (documento base 4.2). Son las propuestas del documento: se
 * confirman con el contrato del backend, que es la autoridad. Única fuente en el frontend.
 * `auth.login` y `redencion.*` no aplican a pantallas del portal y no se incluyen.
 */
export const PERMISSIONS = {
  certificadosConsultar: 'certificados.consultar',
  certificadosDetalle: 'certificados.detalle',
  certificadosCrear: 'certificados.crear',
  foliosGenerar: 'folios.generar',
  foliosAdministrar: 'folios.administrar',
  foliosConsultar: 'folios.consultar',
  foliosExportar: 'folios.exportar',
  usuariosConsultar: 'usuarios.consultar',
  usuariosCrear: 'usuarios.crear',
  usuariosModificar: 'usuarios.modificar',
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

export const ALL_PERMISSIONS: readonly Permission[] = Object.values(PERMISSIONS);

/** Roles del portal (draft lámina 13). */
export const ROLES = ['ADMIN', 'USUARIO'] as const;
export type Role = (typeof ROLES)[number];
