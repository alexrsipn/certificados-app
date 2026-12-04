import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthRepository } from '../../auth/auth.repository';
import { SessionUser } from '../../auth/auth.model';
import { SessionStore } from '../../auth/session.store';
import { ADMIN_USER, BASIC_USER } from '../../auth/testing';
import { Shell } from './shell';

async function menuFor(user: SessionUser): Promise<string[]> {
  TestBed.configureTestingModule({
    imports: [Shell],
    providers: [
      provideRouter([]),
      { provide: AuthRepository, useValue: { logout: () => of(undefined) } },
    ],
  });
  TestBed.inject(SessionStore).set(user);
  const fixture = TestBed.createComponent(Shell);
  await fixture.whenStable();
  const links = (fixture.nativeElement as HTMLElement).querySelectorAll('nav a');
  return Array.from(links, (link) => link.textContent?.trim() ?? '');
}

describe('Shell (marcador)', () => {
  it('shows both menu options to ADMIN', async () => {
    expect(await menuFor(ADMIN_USER)).toEqual(['Consultar certificados', 'Consultar usuarios']);
  });

  it('shows only certificates to USUARIO', async () => {
    expect(await menuFor(BASIC_USER)).toEqual(['Consultar certificados']);
  });
});
