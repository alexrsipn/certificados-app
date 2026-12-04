import { todayIso } from '../../../shared/util/date';
import { roundMoney, toCents } from '../../../shared/util/round-money';
import { Certificate, availableAmount } from './certificate.model';
import { FolioBatchRequest } from './folio.model';

/** Campo del formulario del lote al que corresponde un error (`certificate` = no se puede emitir). */
export type FolioBatchField = 'certificate' | 'quantity' | 'amountPerFolio';

export interface FolioBatchError {
  readonly field: FolioBatchField;
  readonly message: string;
}

/** Monto total del lote (cantidad × monto por folio redondeado). 0 si los datos no son válidos. */
export function batchTotal(request: FolioBatchRequest): number {
  if (!Number.isFinite(request.quantity) || !Number.isFinite(request.amountPerFolio)) return 0;
  return roundMoney(roundMoney(request.amountPerFolio) * request.quantity);
}

/**
 * Motivo por el que el certificado no admite emisión (documento base 7.3: `Activo` y no vencido),
 * o `null` si la admite. No revisa folios ni saldo restantes.
 */
export function folioIssueBlocker(certificate: Certificate, now: Date = new Date()): string | null {
  if (certificate.status !== 'Activo') {
    return 'Solo se pueden emitir folios para certificados activos.';
  }
  if (certificate.expiresAt < todayIso(now)) {
    return 'No se pueden emitir folios: el certificado ya caducó.';
  }
  return null;
}

/** `true` si se puede emitir al menos un folio de $0.01 (activo, vigente, con folios y saldo). */
export function canIssueFolios(certificate: Certificate, now: Date = new Date()): boolean {
  return (
    folioIssueBlocker(certificate, now) === null &&
    certificate.availableFolios > 0 &&
    toCents(availableAmount(certificate)) > 0
  );
}

/**
 * Monto máximo por folio para emitir `quantity` folios sin pasar el saldo (redondeado hacia
 * abajo a centavos). Con $500,000 y 1,200 folios da $416.66. `null` si la cantidad no es válida.
 * TODO(BASE-4): el reparto del residuo (los centavos que sobran) lo define el modelo de saldo.
 */
export function maxAmountPerFolio(certificate: Certificate, quantity: number): number | null {
  if (!Number.isInteger(quantity) || quantity < 1) return null;
  return Math.floor(toCents(availableAmount(certificate)) / quantity) / 100;
}

/**
 * Valida un lote de folios y devuelve el error con su campo, o `null` si es válido.
 * Solo da retroalimentación rápida: la respuesta del servidor es la definitiva.
 */
export function validateFolioBatch(
  certificate: Certificate,
  request: FolioBatchRequest,
  now: Date = new Date(),
): FolioBatchError | null {
  const blocker = folioIssueBlocker(certificate, now);
  if (blocker) return { field: 'certificate', message: blocker };
  if (!Number.isInteger(request.quantity) || request.quantity < 1) {
    return { field: 'quantity', message: 'Indica una cantidad entera mayor a cero.' };
  }
  if (request.quantity > certificate.availableFolios) {
    return {
      field: 'quantity',
      message:
        certificate.availableFolios === 1
          ? 'Solo queda 1 folio disponible.'
          : `Solo quedan ${certificate.availableFolios} folios disponibles.`,
    };
  }
  if (!Number.isFinite(request.amountPerFolio) || roundMoney(request.amountPerFolio) <= 0) {
    return { field: 'amountPerFolio', message: 'El monto por folio debe ser mayor a cero.' };
  }
  if (toCents(batchTotal(request)) > toCents(availableAmount(certificate))) {
    return {
      field: 'amountPerFolio',
      message: 'El monto total del lote supera el saldo disponible del certificado.',
    };
  }
  return null;
}
