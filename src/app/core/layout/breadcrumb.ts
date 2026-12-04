import { ActivatedRouteSnapshot } from '@angular/router';

/**
 * Valor de `data.breadcrumb` en una ruta: texto fijo o función que lo arma con la ruta
 * (por ejemplo, el `:id` del certificado).
 */
export type BreadcrumbData = string | ((route: ActivatedRouteSnapshot) => string | null);

export interface Breadcrumb {
  readonly label: string;
  /** URL absoluta de la ruta que aporta el crumb. */
  readonly url: string;
  /** `false` para el último crumb y para los que llevan a la misma página que el siguiente. */
  readonly link: boolean;
}

/**
 * Crumbs de la rama activa, de la raíz a la hoja. Solo lee el `data.breadcrumb` declarado
 * en cada ruta (`routeConfig.data`), no el heredado por los hijos con `path: ''`.
 */
export function buildBreadcrumbs(root: ActivatedRouteSnapshot): Breadcrumb[] {
  const found: { label: string; url: string }[] = [];
  const segments: string[] = [];

  for (let route: ActivatedRouteSnapshot | null = root; route; route = route.firstChild) {
    segments.push(...route.url.map((segment) => segment.path));
    const label = labelFor(route);
    if (label) found.push({ label, url: '/' + segments.join('/') });
  }

  return found.map((crumb, index) => {
    const next = found[index + 1];
    return { ...crumb, link: next !== undefined && next.url !== crumb.url };
  });
}

function labelFor(route: ActivatedRouteSnapshot): string | null {
  const data = route.routeConfig?.data?.['breadcrumb'] as BreadcrumbData | undefined;
  const label = typeof data === 'function' ? data(route) : data;
  return label?.trim() ? label : null;
}
