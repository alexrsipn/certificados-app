import { MxnPipe, formatMxn } from './mxn.pipe';

describe('formatMxn', () => {
  it('uses two decimals by default', () => {
    expect(formatMxn(1234.5)).toBe('$1,234.50');
  });

  it('rounds to whole pesos with 0 decimals', () => {
    expect(formatMxn(1234.5, 0)).toBe('$1,235');
    expect(formatMxn(500000, 0)).toBe('$500,000');
  });

  it('formats zero and negative amounts', () => {
    expect(formatMxn(0)).toBe('$0.00');
    expect(formatMxn(-416.666)).toBe('-$416.67');
  });
});

describe('MxnPipe', () => {
  const pipe = new MxnPipe();

  it('formats numbers', () => {
    expect(pipe.transform(416.67)).toBe('$416.67');
    expect(pipe.transform(416.67, 0)).toBe('$417');
  });

  it('returns an empty string without a value', () => {
    expect(pipe.transform(null)).toBe('');
    expect(pipe.transform(undefined)).toBe('');
  });
});
