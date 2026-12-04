import { Pipe, PipeTransform } from '@angular/core';

/**
 * Decimales de los montos. TODO(FE-5): suposición del plan, 2 por omisión y 0 en listados y
 * tarjetas de certificados (`mxn:0`).
 */
export type MxnDecimals = 0 | 2;

const formatters = new Map<MxnDecimals, Intl.NumberFormat>();

function formatter(decimals: MxnDecimals): Intl.NumberFormat {
  let current = formatters.get(decimals);
  if (!current) {
    current = new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN',
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    formatters.set(decimals, current);
  }
  return current;
}

/** Monto en pesos mexicanos con formato es-MX (`$1,234.50`). */
export function formatMxn(value: number, decimals: MxnDecimals = 2): string {
  return formatter(decimals).format(value);
}

/** `{{ monto | mxn }}` → `$1,234.50`; `{{ monto | mxn: 0 }}` → `$1,235`. Vacío sin valor. */
@Pipe({ name: 'mxn' })
export class MxnPipe implements PipeTransform {
  transform(value: number | null | undefined, decimals: MxnDecimals = 2): string {
    return value === null || value === undefined ? '' : formatMxn(value, decimals);
  }
}
