import { Folio } from '../../data/folio.model';
import {
  effectiveSelection,
  selectableCodes,
  selectionState,
  toggleAll,
  toggleCode,
} from './folio-selection';

const PAGE: Pick<Folio, 'code' | 'status'>[] = [
  { code: 'A', status: 'Vigente' },
  { code: 'B', status: 'Reservado' },
  { code: 'C', status: 'Vigente' },
  { code: 'D', status: 'Utilizado' },
  { code: 'E', status: 'Caducado' },
];

describe('folio selection', () => {
  it('only Vigente folios are selectable (T-FOL-12)', () => {
    expect(selectableCodes(PAGE)).toEqual(['A', 'C']);
  });

  it('toggles one folio without mutating the previous selection', () => {
    const empty = new Set<string>();
    const one = toggleCode(empty, 'A', true);
    expect([...one]).toEqual(['A']);
    expect(empty.size).toBe(0);
    expect([...toggleCode(one, 'A', false)]).toEqual([]);
  });

  it('"select all" takes only the selectable folios of the page', () => {
    const all = toggleAll(new Set(), PAGE, true);
    expect([...all]).toEqual(['A', 'C']);
    expect(selectionState(all, PAGE)).toBe('all');
    expect([...toggleAll(all, PAGE, false)]).toEqual([]);
  });

  it('reports none, some and all', () => {
    expect(selectionState(new Set(), PAGE)).toBe('none');
    expect(selectionState(new Set(['A']), PAGE)).toBe('some');
    expect(selectionState(new Set(['A', 'C']), PAGE)).toBe('all');
    expect(selectionState(new Set(), [{ code: 'B', status: 'Reservado' }])).toBe('none');
  });

  it('drops codes that left the page or stopped being Vigente', () => {
    const selection = new Set(['A', 'C', 'Z']);
    const reloaded: Pick<Folio, 'code' | 'status'>[] = [
      { code: 'A', status: 'Caducado' },
      { code: 'C', status: 'Vigente' },
    ];
    expect(effectiveSelection(selection, reloaded)).toEqual(['C']);
  });
});
