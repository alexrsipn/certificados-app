import { LOCAL_ROLE_PERMISSIONS } from '../auth/local/local-role-permissions';
import { Permission } from '../auth/permissions';
import { NAV_SECTIONS, visibleNavSections } from './navigation';

function canFor(permissions: readonly Permission[]) {
  return (permission: Permission) => permissions.includes(permission);
}

describe('visibleNavSections', () => {
  it('shows both sections to ADMIN', () => {
    const sections = visibleNavSections(NAV_SECTIONS, canFor(LOCAL_ROLE_PERMISSIONS.ADMIN));

    expect(sections.map((section) => section.label)).toEqual([
      'Gestión Certificados',
      'Gestión Usuarios',
    ]);
  });

  it('hides the users section from USUARIO', () => {
    const sections = visibleNavSections(NAV_SECTIONS, canFor(LOCAL_ROLE_PERMISSIONS.USUARIO));

    expect(sections.map((section) => section.label)).toEqual(['Gestión Certificados']);
    expect(sections[0].items.map((item) => item.path)).toEqual(['/certificados']);
  });

  it('returns nothing without permissions', () => {
    expect(visibleNavSections(NAV_SECTIONS, canFor([]))).toEqual([]);
  });
});
