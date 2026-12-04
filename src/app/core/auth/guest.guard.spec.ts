import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { guestGuard } from './guest.guard';
import { SessionStore } from './session.store';
import { BASIC_USER } from './testing';

function run() {
  return TestBed.runInInjectionContext(() =>
    guestGuard({} as ActivatedRouteSnapshot, { url: '/login' } as RouterStateSnapshot),
  );
}

describe('guestGuard', () => {
  it('lets an anonymous visitor open /login', () => {
    expect(run()).toBe(true);
  });

  it('sends an authenticated user to /certificados', () => {
    TestBed.inject(SessionStore).set(BASIC_USER);

    const result = run();

    expect(result).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toBe('/certificados');
  });
});
