import { Folio, FolioStatusChange } from './folio.model';

/**
 * Un folio solo pasa a `Robo / Extravío` o `Caducado` desde `Vigente` (documento base 7.2).
 * `Reservado` y `Utilizado` dependen de la redención (OIC) y los demás son terminales.
 */
export function canChangeFolioStatus(folio: Pick<Folio, 'status'>): boolean {
  return folio.status === 'Vigente';
}

/** "1 folio" / "3 folios". */
export function folioCountLabel(count: number): string {
  return `${count} ${count === 1 ? 'folio' : 'folios'}`;
}

/** Texto de confirmación de las acciones masivas. TODO(FE-8): texto y motivo por confirmar. */
export function folioStatusConfirmation(count: number, status: FolioStatusChange): string {
  return `¿Marcar ${folioCountLabel(count)} como "${status}"? Esta acción no se puede deshacer.`;
}

/**
 * Valida un cambio de estado masivo sobre los folios del certificado y devuelve el mensaje de
 * error, o `null` si es válido. La operación es atómica: si un folio no cumple, no cambia
 * ninguno. Solo da retroalimentación rápida: el servidor es la autoridad.
 */
export function validateFolioStatusChange(
  folios: readonly Pick<Folio, 'code' | 'status'>[],
  codes: readonly string[],
): string | null {
  if (codes.length === 0) return 'Selecciona al menos un folio.';
  const byCode = new Map(folios.map((folio) => [folio.code, folio]));
  const missing = codes.filter((code) => !byCode.has(code));
  if (missing.length) {
    return `No encontramos ${missing.length === 1 ? 'el folio' : 'los folios'} ${listCodes(missing)} en este certificado.`;
  }
  const blocked = codes.filter((code) => !canChangeFolioStatus(byCode.get(code)!));
  if (blocked.length) {
    return `Solo se pueden marcar folios vigentes. Revisa ${listCodes(blocked)}; no se cambió ningún folio.`;
  }
  return null;
}

/** Hasta 3 códigos y "y N más". */
function listCodes(codes: readonly string[]): string {
  const shown = codes.slice(0, 3).join(', ');
  return codes.length > 3 ? `${shown} y ${codes.length - 3} más` : shown;
}
