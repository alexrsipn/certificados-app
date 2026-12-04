import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DataTable } from './data-table';

@Component({
  imports: [DataTable],
  template: `
    <app-data-table [loading]="loading()" [empty]="empty()">
      <form tableToolbar>Filtros</form>
      <table>
        <thead>
          <tr>
            <th>ID</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>CERT-000125</td>
          </tr>
        </tbody>
      </table>
      <p tableEmpty>Aún no hay certificados</p>
      <footer tableFooter>Mostrando 1 de 1</footer>
    </app-data-table>
  `,
})
class Host {
  readonly loading = signal(false);
  readonly empty = signal(false);
}

async function render() {
  const fixture = TestBed.createComponent(Host);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  return { fixture, element, host: fixture.componentInstance };
}

describe('DataTable', () => {
  it('renders toolbar, table and footer', async () => {
    const { element } = await render();

    expect(element.querySelector('form')?.textContent).toBe('Filtros');
    expect(element.querySelector('[data-table-scroll] table td')?.textContent).toBe('CERT-000125');
    expect(element.querySelector('footer')?.textContent).toBe('Mostrando 1 de 1');
    expect(element.textContent).not.toContain('Aún no hay certificados');
  });

  it('swaps the table for the empty slot', async () => {
    const { fixture, element, host } = await render();

    host.empty.set(true);
    await fixture.whenStable();

    expect(element.querySelector('table')).toBeNull();
    expect(element.textContent).toContain('Aún no hay certificados');
  });

  it('keeps the rows and marks the region busy while loading', async () => {
    const { fixture, element, host } = await render();

    host.loading.set(true);
    await fixture.whenStable();

    expect(element.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(element.querySelector('[role="status"]')?.textContent).toContain('Cargando…');
    expect(element.querySelector('table')).not.toBeNull();
  });

  it('hides the empty slot while the first page is loading', async () => {
    const { fixture, element, host } = await render();

    host.empty.set(true);
    host.loading.set(true);
    await fixture.whenStable();

    expect(element.textContent).not.toContain('Aún no hay certificados');
  });
});
