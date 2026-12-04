/** Formato de IDs que en producción asigna el servidor. Solo lo usa el repositorio `local`. */

/** Los certificados nuevos numeran a partir de este valor + 1. */
export const CERTIFICATE_SEQUENCE_START = 124;

export function formatCertificateId(number: number): string {
  return `CERT-${String(number).padStart(6, '0')}`;
}

/** `CERT-000126` → `000126`. */
export function certificateNumber(certificateId: string): string {
  return certificateId.split('-')[1] ?? '';
}

export function formatFolioCode(certNumber: string, sequence: number): string {
  return `FOL-${certNumber}-${String(sequence).padStart(6, '0')}`;
}

/** Último segmento numérico de un ID (`FOL-000126-000007` → 7). 0 si no es numérico. */
export function trailingNumber(id: string): number {
  const parts = id.split('-');
  return Number(parts[parts.length - 1]) || 0;
}
