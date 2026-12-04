import { convertToParamMap } from '@angular/router';
import { readIsoDate, readOption, readPage, readText, toQueryParams } from './query-params';

/** Lista local: `shared` no importa de features, ni en specs. */
const FOLIO_STATUSES = ['Vigente', 'Robo / Extravío', 'Caducado'] as const;

const params = (values: Record<string, string>) => convertToParamMap(values);

describe('readPage', () => {
  it('reads a valid page and page size', () => {
    expect(readPage(params({ page: '3', pageSize: '25' }))).toEqual({ page: 3, pageSize: 25 });
  });

  it('defaults to page 1 and 10 rows', () => {
    expect(readPage(params({}))).toEqual({ page: 1, pageSize: 10 });
  });

  it.each(['abc', '0', '-1', '2.5', '', '1e3'])('ignores page=%j', (page) => {
    expect(readPage(params({ page })).page).toBe(1);
  });

  it('ignores page sizes outside the options', () => {
    expect(readPage(params({ pageSize: '1000' })).pageSize).toBe(10);
    expect(readPage(params({ pageSize: '20' }), { pageSizeOptions: [20, 40] }).pageSize).toBe(20);
  });
});

describe('readText', () => {
  it('trims and drops empty values', () => {
    expect(readText(params({ promotion: '  Valle Dorado ' }), 'promotion')).toBe('Valle Dorado');
    expect(readText(params({ promotion: '   ' }), 'promotion')).toBeUndefined();
    expect(readText(params({}), 'promotion')).toBeUndefined();
  });
});

describe('readOption', () => {
  it('accepts only values from the list', () => {
    expect(readOption(params({ status: 'Robo / Extravío' }), 'status', FOLIO_STATUSES)).toBe(
      'Robo / Extravío',
    );
    expect(readOption(params({ status: 'vigente' }), 'status', FOLIO_STATUSES)).toBeUndefined();
    expect(readOption(params({}), 'status', FOLIO_STATUSES)).toBeUndefined();
  });
});

describe('readIsoDate', () => {
  it('accepts real yyyy-MM-dd dates', () => {
    expect(readIsoDate(params({ expiresBefore: '2026-12-31' }), 'expiresBefore')).toBe(
      '2026-12-31',
    );
    expect(readIsoDate(params({ expiresBefore: '2028-02-29' }), 'expiresBefore')).toBe(
      '2028-02-29',
    );
  });

  it.each(['2026-02-30', '2026-13-01', '31/12/2026', '2026-1-5', 'mañana'])(
    'rejects %j',
    (value) => {
      expect(readIsoDate(params({ expiresBefore: value }), 'expiresBefore')).toBeUndefined();
    },
  );
});

describe('toQueryParams', () => {
  it('drops empty values and trims text', () => {
    expect(
      toQueryParams({ id: '', promotion: '  Lomas ', type: undefined, status: null, page: 2 }),
    ).toEqual({ promotion: 'Lomas', page: 2 });
  });

  it('omits the default page and page size', () => {
    expect(toQueryParams({ page: 1, pageSize: 10 })).toEqual({});
    expect(toQueryParams({ page: 1, pageSize: 25 })).toEqual({ pageSize: 25 });
  });

  it('round-trips a certificate query through the URL', () => {
    const query = {
      promotion: 'Valle Dorado',
      status: 'Vencido',
      expiresBefore: '2026-12-31',
      page: 2,
      pageSize: 25,
    } as const;
    const map = convertToParamMap(
      Object.fromEntries(Object.entries(toQueryParams(query)).map(([k, v]) => [k, String(v)])),
    );

    expect({
      promotion: readText(map, 'promotion'),
      status: readOption(map, 'status', ['Activo', 'Inactivo', 'Vencido'] as const),
      expiresBefore: readIsoDate(map, 'expiresBefore'),
      ...readPage(map),
    }).toEqual(query);
  });
});
