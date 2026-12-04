import { FOLIO_STATUSES, countFolios, emptyFolioCounts } from './folio.model';

describe('emptyFolioCounts', () => {
  it('has a zero entry for every folio status', () => {
    const counts = emptyFolioCounts();
    expect(Object.keys(counts)).toEqual([...FOLIO_STATUSES]);
    expect(Object.values(counts).every((value) => value === 0)).toBe(true);
  });

  it('returns a new object every time', () => {
    expect(emptyFolioCounts()).not.toBe(emptyFolioCounts());
  });
});

describe('countFolios', () => {
  it('counts folios by status', () => {
    expect(
      countFolios([
        { status: 'Vigente' },
        { status: 'Vigente' },
        { status: 'Reservado' },
        { status: 'Utilizado' },
        { status: 'Caducado' },
      ]),
    ).toEqual({
      Vigente: 2,
      Reservado: 1,
      Utilizado: 1,
      'Robo / Extravío': 0,
      Caducado: 1,
    });
  });

  it('returns zeros for no folios', () => {
    expect(countFolios([])).toEqual(emptyFolioCounts());
  });
});
