import { ParamMap, Params } from '@angular/router';
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS, PageQuery } from '../../core/pagination/page.model';

/**
 * Filtros y página de las listas en la URL (P01, P04, P05). Los nombres en la URL son los
 * campos de la consulta (`?status=Activo&page=2`); el mapeo hacia la API vive en los
 * repositorios `api` (FE-6).
 *
 * Patrón: la página lee `route.queryParamMap` (con `toSignal`) y arma su consulta con los
 * `read*`; "Buscar", "Limpiar" y el paginador navegan con
 * `router.navigate([], { relativeTo: route, queryParams: toQueryParams(query) })`, sin
 * `queryParamsHandling: 'merge'` para que los filtros quitados desaparezcan de la URL.
 */

export interface PageParamOptions {
  readonly pageSizeOptions?: readonly number[];
  readonly defaultPageSize?: number;
}

/** `page` y `pageSize` seguros: valores inválidos vuelven a 1 y al tamaño por omisión. */
export function readPage(params: ParamMap, options: PageParamOptions = {}): PageQuery {
  const { pageSizeOptions = PAGE_SIZE_OPTIONS, defaultPageSize = DEFAULT_PAGE_SIZE } = options;
  const page = readPositiveInteger(params, 'page') ?? 1;
  const requestedSize = readPositiveInteger(params, 'pageSize');
  const pageSize =
    requestedSize !== undefined && pageSizeOptions.includes(requestedSize)
      ? requestedSize
      : defaultPageSize;
  return { page, pageSize };
}

/** Texto recortado; vacío o ausente → `undefined`. */
export function readText(params: ParamMap, key: string): string | undefined {
  return params.get(key)?.trim() || undefined;
}

/** Valor de una lista cerrada (estados, roles, tipos); cualquier otro → `undefined`. */
export function readOption<T extends string>(
  params: ParamMap,
  key: string,
  options: readonly T[],
): T | undefined {
  const value = params.get(key);
  return options.find((option) => option === value);
}

/** Fecha `yyyy-MM-dd` que exista en el calendario; cualquier otra cosa → `undefined`. */
export function readIsoDate(params: ParamMap, key: string): string | undefined {
  const value = params.get(key)?.trim();
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const exists =
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
  return exists ? value : undefined;
}

export type QueryParamValue = string | number | boolean | null | undefined;

/**
 * `queryParams` limpios para `router.navigate`: sin vacíos, textos recortados y sin
 * `page = 1` ni `pageSize` por omisión (`/certificados` en lugar de `?page=1&pageSize=10`).
 */
export function toQueryParams(
  query: Readonly<Record<string, QueryParamValue>>,
  defaultPageSize: number = DEFAULT_PAGE_SIZE,
): Params {
  const params: Params = {};
  for (const [key, raw] of Object.entries(query)) {
    const value = typeof raw === 'string' ? raw.trim() : raw;
    if (value === null || value === undefined || value === '') continue;
    if (key === 'page' && value === 1) continue;
    if (key === 'pageSize' && value === defaultPageSize) continue;
    params[key] = value;
  }
  return params;
}

function readPositiveInteger(params: ParamMap, key: string): number | undefined {
  const value = params.get(key)?.trim();
  if (!value || !/^\d+$/.test(value)) return undefined;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 1 ? number : undefined;
}
