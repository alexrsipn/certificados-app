import { folioDistribution } from './folio-distribution';
import { FOLIO_STATUSES, emptyFolioCounts } from './folio.model';

describe('folioDistribution', () => {
  it('returns the 5 statuses with their share of the issued folios (T-CER-10)', () => {
    const shares = folioDistribution({ ...emptyFolioCounts(), Vigente: 3, Utilizado: 1 });

    expect(shares.map((share) => share.status)).toEqual([...FOLIO_STATUSES]);
    expect(shares.map((share) => share.percent)).toEqual([75, 0, 25, 0, 0]);
  });

  it('is all zeros without issued folios', () => {
    expect(folioDistribution(emptyFolioCounts()).every((share) => share.percent === 0)).toBe(true);
  });
});
