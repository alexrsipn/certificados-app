/** Minúsculas, sin acentos y sin espacios en los extremos, para búsquedas tolerantes. */
export function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** Iniciales para avatares: primera letra de hasta dos palabras, en mayúsculas. */
export function initials(name: string): string {
  const letters = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toLocaleUpperCase('es-MX'));
  return letters.join('') || '?';
}
