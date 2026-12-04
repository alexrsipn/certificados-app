import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EmptyState } from './empty-state';

@Component({
  imports: [EmptyState],
  template: `
    <app-empty-state icon="search" title="No hay coincidencias" message="Prueba con otros filtros.">
      <button type="button">Limpiar filtros</button>
    </app-empty-state>
    <app-empty-state title="Aún no hay certificados" />
  `,
})
class Host {}

describe('EmptyState', () => {
  it('shows title, message, icon and projected actions', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const [withActions, bare] = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('app-empty-state'),
    );

    expect(withActions.querySelector('h2')?.textContent).toBe('No hay coincidencias');
    expect(withActions.textContent).toContain('Prueba con otros filtros.');
    expect(withActions.querySelector('button')?.textContent).toBe('Limpiar filtros');
    expect(withActions.querySelector('circle')?.namespaceURI).toBe('http://www.w3.org/2000/svg');

    expect(bare.querySelector('h2')?.textContent).toBe('Aún no hay certificados');
    expect(bare.querySelectorAll('p')).toHaveLength(0);
  });
});
