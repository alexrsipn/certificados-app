import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import { SessionStore } from '../../auth/session.store';
import { ADMIN_USER } from '../../auth/testing';
import { provideTestAppConfig } from '../../config/testing';
import { Shell } from './shell';

@Component({ template: '<p>Página</p>' })
class Page {}

async function render() {
  TestBed.configureTestingModule({
    providers: [
      provideRouter([
        {
          path: '',
          component: Shell,
          children: [
            { path: 'uno', component: Page },
            { path: 'dos', component: Page },
          ],
        },
      ]),
      provideTestAppConfig(),
      { provide: AuthService, useValue: { logout: () => of(undefined) } },
    ],
  });
  TestBed.inject(SessionStore).set(ADMIN_USER);
  const harness = await RouterTestingHarness.create();
  await harness.navigateByUrl('/uno');
  const element = harness.routeNativeElement as HTMLElement;
  const menuButton = element.querySelector<HTMLButtonElement>('[aria-controls="app-sidebar"]')!;
  const aside = element.querySelector('aside')!;
  const open = async () => {
    menuButton.click();
    await harness.fixture.whenStable();
  };
  return { harness, element, menuButton, aside, open };
}

describe('Shell', () => {
  it('renders the page inside the layout', async () => {
    const { element } = await render();

    expect(element.querySelector('main')?.textContent).toContain('Página');
  });

  it('opens and closes the mobile menu with its button', async () => {
    const { menuButton, aside, open } = await render();
    expect(menuButton.getAttribute('aria-expanded')).toBe('false');
    expect(menuButton.getAttribute('aria-label')).toBe('Abrir menú');

    await open();
    expect(menuButton.getAttribute('aria-expanded')).toBe('true');
    expect(menuButton.getAttribute('aria-label')).toBe('Cerrar menú');
    expect(aside.hasAttribute('data-open')).toBe(true);

    await open();
    expect(aside.hasAttribute('data-open')).toBe(false);
  });

  it('closes with Escape and gives the focus back to the menu button', async () => {
    const { harness, menuButton, aside, open } = await render();
    await open();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await harness.fixture.whenStable();

    expect(aside.hasAttribute('data-open')).toBe(false);
    expect(document.activeElement).toBe(menuButton);
  });

  it('closes with the backdrop', async () => {
    const { harness, element, aside, open } = await render();
    await open();

    element.querySelector<HTMLButtonElement>('button.fixed[aria-label="Cerrar menú"]')!.click();
    await harness.fixture.whenStable();

    expect(aside.hasAttribute('data-open')).toBe(false);
    expect(element.querySelector('button.fixed')).toBeNull();
  });

  it('leaves only the menu reachable and locks the scroll while it is open', async () => {
    const { harness, element, aside, open } = await render();
    const content = element.querySelector('main')!.parentElement!;
    expect(content.hasAttribute('inert')).toBe(false);

    await open();
    expect(content.hasAttribute('inert')).toBe(true);
    expect(aside.closest('[inert]')).toBeNull();
    expect(document.documentElement.style.overflow).toBe('hidden');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await harness.fixture.whenStable();
    expect(content.hasAttribute('inert')).toBe(false);
    expect(document.documentElement.style.overflow).toBe('');
  });

  it('skips to the content without navigating', async () => {
    const { element } = await render();

    element.querySelector<HTMLAnchorElement>('a[href="#contenido"]')!.click();

    expect(document.activeElement).toBe(element.querySelector('main'));
    expect(TestBed.inject(Router).url).toBe('/uno');
  });

  it('focuses the content on a route change but not on a query change', async () => {
    const { harness, element, menuButton } = await render();
    const router = TestBed.inject(Router);

    menuButton.focus();
    await router.navigateByUrl('/uno?page=2');
    await harness.fixture.whenStable();
    expect(document.activeElement).toBe(menuButton);

    await router.navigateByUrl('/dos');
    await harness.fixture.whenStable();
    expect(document.activeElement).toBe(element.querySelector('main'));
  });

  it('closes after a navigation', async () => {
    const { harness, aside, open } = await render();
    await open();

    await TestBed.inject(Router).navigateByUrl('/dos');
    await harness.fixture.whenStable();

    expect(aside.hasAttribute('data-open')).toBe(false);
  });
});
