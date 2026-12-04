/** Bloqueos activos; el scroll se libera al soltar el último. */
let locks = 0;
let overflow = '';
let paddingRight = '';

/**
 * Bloquea el scroll de la página (modal, menú móvil) y rellena el `body` con el ancho de la
 * barra que desaparece, para que el contenido no se desplace. Devuelve la función que lo suelta.
 */
export function lockPageScroll(document: Document): () => void {
  const root = document.documentElement;
  const { body } = document;
  if (locks++ === 0) {
    overflow = root.style.overflow;
    paddingRight = body.style.paddingRight;
    // Se mide antes de ocultar el scroll; con barras superpuestas el ancho es 0.
    const scrollbar = (document.defaultView?.innerWidth ?? 0) - root.clientWidth;
    root.style.overflow = 'hidden';
    if (scrollbar > 0) body.style.paddingRight = `${scrollbar}px`;
  }

  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--locks > 0) return;
    root.style.overflow = overflow;
    body.style.paddingRight = paddingRight;
  };
}
