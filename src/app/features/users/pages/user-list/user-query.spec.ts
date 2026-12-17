import { convertToParamMap } from '@angular/router';
import { hasUserFilters, readUserQuery } from './user-query';

describe('readUserQuery', () => {
  it('reads the filters and the page from the URL', () => {
    const query = readUserQuery(
      convertToParamMap({ search: ' ana ', role: 'ADMIN', status: 'Inactivo', page: '2' }),
    );

    expect(query).toEqual({
      search: 'ana',
      role: 'ADMIN',
      status: 'Inactivo',
      page: 2,
      pageSize: 10,
    });
    expect(hasUserFilters(query)).toBe(true);
  });

  it('ignores invalid values', () => {
    const query = readUserQuery(convertToParamMap({ role: 'root', status: 'x', page: '0' }));

    expect(query.role).toBeUndefined();
    expect(query.status).toBeUndefined();
    expect(query.page).toBe(1);
    expect(hasUserFilters(query)).toBe(false);
  });
});
