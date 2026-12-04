import { todayIso } from './date';

/**
 * Tiempo antes de liberar la URL temporal. Liberarla en el mismo tick puede cancelar la
 * descarga en algunos navegadores.
 */
export const REVOKE_DELAY_MS = 40_000;

/** Descarga un archivo generado en el navegador (por ejemplo, el Excel de folios). */
export function downloadBlob(blob: Blob, fileName: string, doc: Document = document): void {
  const url = URL.createObjectURL(blob);
  const link = doc.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  link.style.display = 'none';
  doc.body.append(link);
  try {
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
  }
}

/** `datedFileName('folios-CERT-000125', 'xlsx')` → `folios-CERT-000125-2026-12-03.xlsx`. */
export function datedFileName(base: string, extension: string, now: Date = new Date()): string {
  return `${base}-${todayIso(now)}.${extension.replace(/^\./, '')}`;
}
