import { convertToParamMap } from '@angular/router';
import { hasFolioFilters, readFolioQuery } from './folio-query';

describe('readFolioQuery', () => {
  it('reads the filters and page from the URL', () => {
    const query = readFolioQuery(
      convertToParamMap({
        code: ' FOL-000125 ',
        status: 'Robo / Extravío',
        billingAccount: 'BA-1',
        page: '3',
        pageSize: '25',
      }),
    );
    expect(query).toEqual({
      code: 'FOL-000125',
      status: 'Robo / Extravío',
      billingAccount: 'BA-1',
      page: 3,
      pageSize: 25,
    });
  });

  it('ignores invalid values', () => {
    expect(
      readFolioQuery(
        convertToParamMap({ status: 'Activo', code: '  ', page: '-1', pageSize: '7' }),
      ),
    ).toEqual({
      code: undefined,
      status: undefined,
      billingAccount: undefined,
      page: 1,
      pageSize: 10,
    });
  });
});

describe('hasFolioFilters', () => {
  it('is true only with a filter, not with paging', () => {
    expect(hasFolioFilters({ page: 2, pageSize: 10 })).toBe(false);
    expect(hasFolioFilters({ page: 1, pageSize: 10, status: 'Vigente' })).toBe(true);
    expect(hasFolioFilters({ page: 1, pageSize: 10, billingAccount: 'BA' })).toBe(true);
  });
});
