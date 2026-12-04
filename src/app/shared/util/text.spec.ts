import { initials, normalizeText } from './text';

describe('normalizeText', () => {
  it('removes accents, lowercases and trims', () => {
    expect(normalizeText('  Gestión ÁRBOL ')).toBe('gestion arbol');
  });
});

describe('initials', () => {
  it('takes the first letter of the first two words', () => {
    expect(initials('Ana María López')).toBe('AM');
  });

  it('works with a single word and extra spaces', () => {
    expect(initials('  ernesto  ')).toBe('E');
  });

  it('keeps accented letters', () => {
    expect(initials('Úrsula Ñúñez')).toBe('ÚÑ');
  });

  it('returns a placeholder for an empty name', () => {
    expect(initials('   ')).toBe('?');
  });
});
