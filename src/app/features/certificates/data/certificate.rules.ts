import { todayIso } from '../../../shared/util/date';
import { roundMoney } from '../../../shared/util/round-money';
import { CertificateDraft, CertificateStatus } from './certificate.model';

export const DESCRIPTION_MAX_LENGTH = 500;
export const EXPIRY_NOT_FUTURE_MESSAGE = 'La fecha de caducidad debe ser posterior a hoy.';

/**
 * Convierte "Centro, Norte" en `['Centro', 'Norte']`, sin vacíos ni duplicados (sin distinguir
 * mayúsculas; se conserva la primera forma escrita).
 */
export function parseRpts(text: string): string[] {
  const unique = new Map<string, string>();
  for (const value of text.split(',').map((part) => part.trim())) {
    const key = value.toLocaleLowerCase('es-MX');
    if (value && !unique.has(key)) unique.set(key, value);
  }
  return [...unique.values()];
}

/** La caducidad de un certificado nuevo debe ser posterior a hoy (documento base, P02). */
export function isFutureDate(date: string, today: string = todayIso()): boolean {
  return date > today;
}

export function hasAtMostTwoDecimals(value: number): boolean {
  return Math.abs(roundMoney(value) - value) < 1e-9;
}

/** `Vencido` si la fecha de caducidad ya pasó; en otro caso `Activo`. */
export function resolveInitialStatus(
  expiresAt: string,
  today: string = todayIso(),
): CertificateStatus {
  return expiresAt < today ? 'Vencido' : 'Activo';
}

/**
 * Valida el formulario de certificado y devuelve el mensaje de error, o `null` si es válido.
 * Solo da retroalimentación rápida: la respuesta del servidor es la definitiva.
 */
export function validateCertificateDraft(
  draft: CertificateDraft,
  today: string = todayIso(),
): string | null {
  const hasRequiredText = [
    draft.promotion,
    draft.subpromotion,
    draft.type,
    draft.expiresAt,
    draft.description,
  ].every((value) => value.trim().length > 0);

  if (
    !hasRequiredText ||
    !Number.isFinite(draft.totalAmount) ||
    draft.totalAmount <= 0 ||
    !Number.isInteger(draft.totalFolios) ||
    draft.totalFolios <= 0 ||
    draft.authorizedRpts.length === 0
  ) {
    return 'Revisa los campos obligatorios. El monto, los folios y los RPT deben ser válidos.';
  }
  if (draft.description.trim().length > DESCRIPTION_MAX_LENGTH) {
    return `La descripción no puede exceder ${DESCRIPTION_MAX_LENGTH} caracteres.`;
  }
  if (!isFutureDate(draft.expiresAt, today)) return EXPIRY_NOT_FUTURE_MESSAGE;
  return null;
}
