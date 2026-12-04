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

/** Lo que queda sin poder emitirse después de un lote: saldo sin folios o folios sin saldo. */
export type StrandedAfterBatch =
  | { readonly kind: 'amount'; readonly amount: number }
  | { readonly kind: 'folios'; readonly folios: number };

/**
 * Avisa si el lote deja saldo sin folios para emitirlo, o folios sin saldo para respaldarlos.
 * Solo es un aviso: no bloquea el lote.
 * TODO(BASE-4): falta definir si este caso se permite, se advierte o se bloquea.
 */
export function strandedAfterBatch(
  certificate: Certificate,
  request: FolioBatchRequest,
): StrandedAfterBatch | null {
  const folios = certificate.availableFolios - request.quantity;
  const amountCents = toCents(availableAmount(certificate)) - toCents(batchTotal(request));
  if (folios === 0 && amountCents > 0) return { kind: 'amount', amount: amountCents / 100 };
  if (folios > 0 && amountCents < folios) return { kind: 'folios', folios };
  return null;
}

/**
 * Motivo por el que ya no se pueden emitir folios adicionales, o `null` si se puede.
 * Lo usa P04 para explicar por qué "Emitir folios adicionales" está deshabilitado.
 */
export function issueMoreBlocker(certificate: Certificate, now: Date = new Date()): string | null {
  if (certificate.status !== 'Activo') {
    return `No se pueden emitir más folios: el certificado está ${certificate.status}.`;
  }
  if (certificate.expiresAt < todayIso(now)) {
    const [year, month, day] = certificate.expiresAt.split('-');
    return `No se pueden emitir más folios: el certificado caducó el ${day}/${month}/${year}.`;
  }
  if (certificate.availableFolios <= 0) return 'Ya no quedan folios por emitir.';
  if (toCents(availableAmount(certificate)) <= 0) return 'Ya no queda saldo para emitir folios.';
  return null;
}
