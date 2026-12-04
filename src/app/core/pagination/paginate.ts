import { Page, PageQuery } from './page.model';

/**
 * Pagina un arreglo en memoria. Solo para los repositorios `local`:
 * con el backend real el servidor pagina y esta función se elimina.
 */
export function paginate<T>(items: readonly T[], query: PageQuery): Page<T> {
  const pageSize = Math.max(1, Math.floor(query.pageSize));
  const page = Math.max(1, Math.floor(query.page));
  const start = (page - 1) * pageSize;
  return { items: items.slice(start, start + pageSize), total: items.length, page, pageSize };
}
