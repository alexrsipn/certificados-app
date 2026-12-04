/** Redondea a 2 decimales (centavos). */
export function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Convierte a centavos enteros para comparar importes sin errores de punto flotante. */
export function toCents(value: number): number {
  return Math.round(roundMoney(value) * 100);
}
