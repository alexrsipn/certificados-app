import { PERMISSIONS, Permission } from '../auth/permissions';

/** Ícono del sidebar; los SVG viven en la plantilla del sidebar. */
export type NavIcon = 'certificates' | 'users';

export interface NavItem {
  readonly label: string;
  readonly icon: NavIcon;
  readonly path: string;
  readonly permission: Permission;
}

export interface NavSection {
  /** El sidebar lo muestra en mayúsculas; el breadcrumb lo usa tal cual. */
  readonly label: string;
  readonly items: readonly NavItem[];
}

/** Menú del portal (draft v02). Cada opción se muestra solo con su permiso. */
export const NAV_SECTIONS: readonly NavSection[] = [
  {
    label: 'Gestión Certificados',
    items: [
      {
        label: 'Consultar certificados',
        icon: 'certificates',
        path: '/certificados',
        permission: PERMISSIONS.certificadosConsultar,
      },
    ],
  },
  {
    label: 'Gestión Usuarios',
    items: [
      {
        label: 'Consultar usuarios',
        icon: 'users',
        path: '/usuarios',
        permission: PERMISSIONS.usuariosConsultar,
      },
    ],
  },
];

/** Opciones permitidas, sin secciones vacías. */
export function visibleNavSections(
  sections: readonly NavSection[],
  can: (permission: Permission) => boolean,
): NavSection[] {
  return sections
    .map((section) => ({ ...section, items: section.items.filter((item) => can(item.permission)) }))
    .filter((section) => section.items.length > 0);
}
