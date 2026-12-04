import { roundMoney, toCents } from './round-money';

describe('roundMoney', () => {
  it('rounds to 2 decimals', () => {
    expect(roundMoney(10.126)).toBe(10.13);
    expect(roundMoney(10.124)).toBe(10.12);
  });

  it('rounds half-cent values up despite floating point', () => {
    expect(roundMoney(1.005)).toBe(1.01);
  });

  it('keeps already rounded values', () => {
    expect(roundMoney(250)).toBe(250);
  });
});

describe('toCents', () => {
  it('returns integer cents', () => {
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents(125000)).toBe(12500000);
  });
});
