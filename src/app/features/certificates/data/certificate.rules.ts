import { todayIso } from '../../../shared/util/date';
import { CertificateDraft, CertificateStatus } from './certificate.model';

export const DESCRIPTION_MAX_LENGTH = 500;

/** Convierte "Centro, Norte" en `['Centro', 'Norte']`, sin vacíos. */
export function parseRpts(text: string): string[] {
  return text
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);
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
export function validateCertificateDraft(draft: CertificateDraft): string | null {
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
  return null;
}
