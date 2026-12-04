import { TestBed } from '@angular/core/testing';
import { UserFilterValues } from '../../pages/user-list/user-query';
import { UserFilters } from './user-filters';

async function render(value: UserFilterValues = {}) {
  const fixture = TestBed.createComponent(UserFilters);
  fixture.componentRef.setInput('value', value);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const control = (name: string) =>
    element.querySelector<HTMLInputElement>(`[formControlName="${name}"]`)!;
  const emitted: UserFilterValues[] = [];
  fixture.componentInstance.search.subscribe((filters) => emitted.push(filters));
  return { element, control, emitted };
}

describe('UserFilters', () => {
  it('fills the form with the current filters', async () => {
    const { control } = await render({ search: 'ana', role: 'ADMIN', status: 'Activo' });

    expect(control('search').value).toBe('ana');
    expect(control('role').value).toBe('ADMIN');
    expect(control('status').value).toBe('Activo');
  });

  it('emits trimmed filters only on submit', async () => {
    const { element, control, emitted } = await render();
    control('search').value = '  ana  ';
    control('search').dispatchEvent(new Event('input'));
    expect(emitted).toEqual([]);

    element.querySelector('form')!.dispatchEvent(new Event('submit'));

    expect(emitted).toEqual([{ search: 'ana', role: undefined, status: undefined }]);
  });
});
