/**
 * Devuelve `value` solo si es una ruta interna de la app (`/…`). Evita redirecciones abiertas
 * con `returnUrl=//otro-sitio` o `returnUrl=https://…`.
 */
export function safeReturnUrl(value: string | null | undefined): string | null {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) {
    return null;
  }
  return value;
}
