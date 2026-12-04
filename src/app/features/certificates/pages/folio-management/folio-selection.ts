import { Folio } from '../../data/folio.model';
import { canChangeFolioStatus } from '../../data/folio-status.rules';

/**
 * Selección masiva de P04, como funciones puras sobre un `Set` de códigos.
 * Solo abarca la página visible (FE-9) y solo folios que pueden cambiar de estado (Vigente).
 * TODO(FE-9): "seleccionar todos los que coinciden con el filtro" si el backend lo permite.
 */
export type SelectionState = 'none' | 'some' | 'all';

type SelectableFolio = Pick<Folio, 'code' | 'status'>;

/** Códigos de la página que se pueden seleccionar. */
export function selectableCodes(items: readonly SelectableFolio[]): string[] {
  return items.filter(canChangeFolioStatus).map((folio) => folio.code);
}

/** Lo seleccionado que sigue en la página y sigue siendo seleccionable (por ejemplo, tras recargar). */
export function effectiveSelection(
  selection: ReadonlySet<string>,
  items: readonly SelectableFolio[],
): string[] {
  return selectableCodes(items).filter((code) => selection.has(code));
}

export function toggleCode(
  selection: ReadonlySet<string>,
  code: string,
  checked: boolean,
): Set<string> {
  const next = new Set(selection);
  if (checked) next.add(code);
  else next.delete(code);
  return next;
}

/** Casilla del encabezado: marca o desmarca todos los seleccionables de la página. */
export function toggleAll(
  selection: ReadonlySet<string>,
  items: readonly SelectableFolio[],
  checked: boolean,
): Set<string> {
  const next = new Set(selection);
  for (const code of selectableCodes(items)) {
    if (checked) next.add(code);
    else next.delete(code);
  }
  return next;
}

export function selectionState(
  selection: ReadonlySet<string>,
  items: readonly SelectableFolio[],
): SelectionState {
  const selectable = selectableCodes(items);
  const selected = selectable.filter((code) => selection.has(code)).length;
  if (selected === 0) return 'none';
  return selected === selectable.length ? 'all' : 'some';
}
