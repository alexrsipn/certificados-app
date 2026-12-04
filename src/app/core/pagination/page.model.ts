export const DEFAULT_PAGE_SIZE = 10;

/** Consulta paginada. `page` empieza en 1. Los filtros de cada feature extienden esta interfaz. */
export interface PageQuery {
  readonly page: number;
  readonly pageSize: number;
}

/** Respuesta paginada de los repositorios. `total` es el conteo con filtros, sin paginar. */
export interface Page<T> {
  readonly items: readonly T[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}
