import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PageQuery } from '../../../core/pagination/page.model';
import { Paginator } from './paginator';

@Component({
  imports: [Paginator],
  template: `
    <app-paginator
      itemLabel="certificados"
      [page]="page()"
      [pageSize]="pageSize()"
      [total]="total()"
      (pageChange)="changes.push($event)"
    />
  `,
})
class Host {
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly total = signal(45);
  readonly changes: PageQuery[] = [];
}

async function render(page = 1, total = 45) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.page.set(page);
  fixture.componentInstance.total.set(total);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const button = (text: string) =>
    Array.from(element.querySelectorAll('button')).find((b) => b.textContent?.trim() === text)!;
  return { fixture, element, host: fixture.componentInstance, button };
}

describe('Paginator', () => {
  it('summarizes the current page', async () => {
    const { element } = await render(2);

    expect(element.textContent).toContain('Mostrando 10 de 45 certificados');
    expect(element.textContent).toContain('Página 2 de 5');
  });

  it('counts only the rows of the last page', async () => {
    const { element } = await render(5);

    expect(element.textContent).toContain('Mostrando 5 de 45 certificados');
  });

  it('disables Anterior on the first page and Siguiente on the last', async () => {
    const first = await render(1);
    expect(first.button('Anterior').disabled).toBe(true);
    expect(first.button('Siguiente').disabled).toBe(false);

    first.host.page.set(5);
    await first.fixture.whenStable();
    expect(first.button('Anterior').disabled).toBe(false);
    expect(first.button('Siguiente').disabled).toBe(true);
  });

  it('emits the next and previous page', async () => {
    const { host, button } = await render(2);

    button('Siguiente').click();
    button('Anterior').click();

    expect(host.changes).toEqual([
      { page: 3, pageSize: 10 },
      { page: 1, pageSize: 10 },
    ]);
  });

  it('goes back to page 1 when the page size changes', async () => {
    const { element, host } = await render(3);
    const select = element.querySelector('select')!;

    expect(Array.from(select.options, (option) => option.value)).toEqual(['10', '25', '50']);
    expect(select.value).toBe('10');

    select.value = '25';
    select.dispatchEvent(new Event('change'));

    expect(host.changes).toEqual([{ page: 1, pageSize: 25 }]);
  });

  it('handles an empty result', async () => {
    const { element, button } = await render(1, 0);

    expect(element.textContent).toContain('Mostrando 0 de 0 certificados');
    expect(element.textContent).toContain('Página 1 de 1');
    expect(button('Anterior').disabled).toBe(true);
    expect(button('Siguiente').disabled).toBe(true);
  });
});
