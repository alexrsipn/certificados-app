import { roundMoney, toCents } from '../../../shared/util/round-money';
import { Certificate, availableAmount } from './certificate.model';
import { FolioBatchRequest } from './folio.model';

/** Monto total del lote (cantidad × monto por folio redondeado). 0 si los datos no son válidos. */
export function batchTotal(request: FolioBatchRequest): number {
  if (!Number.isFinite(request.quantity) || !Number.isFinite(request.amountPerFolio)) return 0;
  return roundMoney(roundMoney(request.amountPerFolio) * request.quantity);
}

/**
 * Valida un lote de folios y devuelve el mensaje de error, o `null` si es válido.
 * Solo da retroalimentación rápida: la respuesta del servidor es la definitiva.
 */
export function validateFolioBatch(
  certificate: Certificate,
  request: FolioBatchRequest,
): string | null {
  if (certificate.status !== 'Activo') {
    return 'Solo se pueden emitir folios para certificados activos.';
  }
  if (!Number.isInteger(request.quantity) || request.quantity < 1) {
    return 'Indica una cantidad entera mayor a cero.';
  }
  if (request.quantity > certificate.availableFolios) {
    return certificate.availableFolios === 1
      ? 'Solo queda 1 folio disponible.'
      : `Solo quedan ${certificate.availableFolios} folios disponibles.`;
  }
  if (!Number.isFinite(request.amountPerFolio) || roundMoney(request.amountPerFolio) <= 0) {
    return 'El monto por folio debe ser mayor a cero.';
  }
  if (toCents(batchTotal(request)) > toCents(availableAmount(certificate))) {
    return 'El monto total del lote supera el saldo disponible del certificado.';
  }
  return null;
}
