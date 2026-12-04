import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { SessionUser } from '../../auth/auth.model';
import { SessionStore } from '../../auth/session.store';
import { ADMIN_USER, BASIC_USER } from '../../auth/testing';
import { Sidebar } from './sidebar';

@Component({ template: '' })
class Page {}

@Component({
  imports: [Sidebar],
  template: `<app-sidebar [open]="open()" (navigated)="navigations = navigations + 1" />`,
})
class Host {
  readonly open = signal(false);
  navigations = 0;
}

async function render(user: SessionUser) {
  TestBed.configureTestingModule({
    imports: [Host],
    providers: [provideRouter([{ path: '**', component: Page }])],
  });
  TestBed.inject(SessionStore).set(user);
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  return { fixture, element, aside: element.querySelector('aside')! };
}

function texts(element: HTMLElement, selector: string): string[] {
  return Array.from(element.querySelectorAll(selector), (node) => node.textContent?.trim() ?? '');
}

describe('Sidebar', () => {
  it('shows both sections to ADMIN', async () => {
    const { element } = await render(ADMIN_USER);

    expect(texts(element, 'nav p')).toEqual(['Gestión Certificados', 'Gestión Usuarios']);
    expect(texts(element, 'nav a')).toEqual(['Consultar certificados', 'Consultar usuarios']);
  });

  it('shows only certificates to USUARIO', async () => {
    const { element } = await render(BASIC_USER);

    expect(texts(element, 'nav p')).toEqual(['Gestión Certificados']);
    expect(texts(element, 'nav a')).toEqual(['Consultar certificados']);
  });

  it('shows the session profile with initials, name and role', async () => {
    const { aside } = await render(ADMIN_USER);
    const profile = aside.lastElementChild as HTMLElement;

    expect(profile.textContent).toContain('AD');
    expect(profile.textContent).toContain('Admin de Prueba');
    expect(profile.textContent).toContain('ADMIN');
  });

  it('gives every option a yellow bar that shows when it is the current page', async () => {
    const { element } = await render(ADMIN_USER);

    for (const link of element.querySelectorAll('nav a')) {
      const bar = link.querySelector('span')!;
      expect(bar.classList).toContain('bg-brand-yellow');
      expect(bar.classList).toContain('group-aria-[current=page]:block');
    }
  });

  it('reflects the open input in data-open', async () => {
    const { fixture, aside } = await render(BASIC_USER);
    expect(aside.hasAttribute('data-open')).toBe(false);

    fixture.componentInstance.open.set(true);
    await fixture.whenStable();

    expect(aside.hasAttribute('data-open')).toBe(true);
  });

  it('moves the focus into the menu when it opens', async () => {
    const { fixture, element } = await render(BASIC_USER);

    fixture.componentInstance.open.set(true);
    await fixture.whenStable();

    expect(document.activeElement).toBe(element.querySelector('nav a'));
  });

  it('emits navigated when an option is chosen', async () => {
    const { fixture, element } = await render(ADMIN_USER);

    (element.querySelector('nav a') as HTMLAnchorElement).click();
    await fixture.whenStable();

    expect(fixture.componentInstance.navigations).toBe(1);
  });
});
