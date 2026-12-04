import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { authGuard } from './auth.guard';
import { SessionStore } from './session.store';
import { BASIC_USER } from './testing';

function run(url: string) {
  return TestBed.runInInjectionContext(() =>
    authGuard({} as ActivatedRouteSnapshot, { url } as RouterStateSnapshot),
  );
}

describe('authGuard', () => {
  it('lets an authenticated user through', () => {
    TestBed.inject(SessionStore).set(BASIC_USER);

    expect(run('/certificados')).toBe(true);
  });

  it('redirects to /login keeping the full destination as returnUrl', () => {
    const result = run('/certificados/CERT-000125/folios?page=2');

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe(
      '/login?returnUrl=%2Fcertificados%2FCERT-000125%2Ffolios%3Fpage%3D2',
    );
  });
});
