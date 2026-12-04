import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, RouterLink } from '@angular/router';
import { Button, ButtonVariant } from './button';

@Component({
  imports: [Button, RouterLink],
  template: `
    <button
      appButton
      type="submit"
      class="w-full"
      [variant]="variant()"
      [loading]="loading()"
      [disabled]="loading()"
    >
      Guardar
    </button>
    <a appButton variant="secondary" size="sm" routerLink="/certificados">Volver</a>
  `,
})
class Host {
  readonly variant = signal<ButtonVariant>('primary');
  readonly loading = signal(false);
}

async function render() {
  TestBed.configureTestingModule({ imports: [Host], providers: [provideRouter([])] });
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    button: element.querySelector('button')!,
    link: element.querySelector('a')!,
  };
}

describe('Button', () => {
  it('styles a native button and keeps the consumer attributes and classes', async () => {
    const { button } = await render();

    expect(button.type).toBe('submit');
    expect(button.classList).toContain('w-full');
    expect(button.classList).toContain('bg-accent');
    expect(button.textContent?.trim()).toBe('Guardar');
  });

  it('switches the variant', async () => {
    const { fixture, button } = await render();

    fixture.componentInstance.variant.set('danger');
    await fixture.whenStable();

    expect(button.classList).toContain('bg-danger');
    expect(button.classList).not.toContain('bg-accent');
  });

  it('shows a spinner and aria-busy while loading', async () => {
    const { fixture, button } = await render();
    expect(button.hasAttribute('aria-busy')).toBe(false);
    expect(button.querySelector('[data-spinner]')).toBeNull();

    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();

    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.querySelector('[data-spinner]')).not.toBeNull();
    expect(button.disabled).toBe(true);
  });

  it('works on links with size sm', async () => {
    const { link } = await render();

    expect(link.getAttribute('href')).toBe('/certificados');
    expect(link.classList).toContain('border-line');
    expect(link.classList).toContain('min-h-8');
  });
});
