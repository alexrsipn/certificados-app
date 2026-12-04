import { TestBed } from '@angular/core/testing';
import { PERMISSIONS } from './permissions';
import { SessionStore } from './session.store';
import { ADMIN_USER, BASIC_USER } from './testing';

describe('SessionStore', () => {
  let store: SessionStore;

  beforeEach(() => {
    store = TestBed.inject(SessionStore);
  });

  it('starts anonymous without permissions', () => {
    expect(store.user()).toBeNull();
    expect(store.isAuthenticated()).toBe(false);
    expect(store.role()).toBeNull();
    expect(store.can(PERMISSIONS.certificadosConsultar)).toBe(false);
  });

  it('exposes the user, role and permissions after set', () => {
    store.set(BASIC_USER);

    expect(store.isAuthenticated()).toBe(true);
    expect(store.role()).toBe('USUARIO');
    expect(store.can(PERMISSIONS.foliosExportar)).toBe(true);
    expect(store.can(PERMISSIONS.usuariosConsultar)).toBe(false);
  });

  it('canAny is true when at least one permission is granted', () => {
    store.set(BASIC_USER);

    expect(store.canAny([PERMISSIONS.foliosGenerar, PERMISSIONS.foliosConsultar])).toBe(true);
    expect(store.canAny([PERMISSIONS.foliosGenerar, PERMISSIONS.usuariosCrear])).toBe(false);
    expect(store.canAny([])).toBe(false);
  });

  it('replaces and clears the session', () => {
    store.set(BASIC_USER);
    store.set(ADMIN_USER);
    expect(store.can(PERMISSIONS.usuariosConsultar)).toBe(true);

    store.clear();
    expect(store.isAuthenticated()).toBe(false);
    expect(store.permissions().size).toBe(0);
  });
});
