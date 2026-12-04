import { TestBed } from '@angular/core/testing';
import { Route, Router, UrlTree } from '@angular/router';
import { permissionGuard } from './permission.guard';
import { PERMISSIONS } from './permissions';
import { SessionStore } from './session.store';
import { ADMIN_USER, BASIC_USER } from './testing';

function run(...permissions: Parameters<typeof permissionGuard>) {
  return TestBed.runInInjectionContext(() => permissionGuard(...permissions)({} as Route, []));
}

describe('permissionGuard', () => {
  it('allows a user with the permission', () => {
    TestBed.inject(SessionStore).set(ADMIN_USER);

    expect(run(PERMISSIONS.usuariosConsultar)).toBe(true);
  });

  it('allows a user with any of several permissions', () => {
    TestBed.inject(SessionStore).set(BASIC_USER);

    expect(run(PERMISSIONS.foliosGenerar, PERMISSIONS.foliosConsultar)).toBe(true);
  });

  it('redirects a user without the permission to /certificados', () => {
    TestBed.inject(SessionStore).set(BASIC_USER);

    const result = run(PERMISSIONS.usuariosConsultar);

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/certificados');
  });

  it('lets an anonymous visitor through so authGuard can send them to /login', () => {
    expect(run(PERMISSIONS.usuariosConsultar)).toBe(true);
  });
});
