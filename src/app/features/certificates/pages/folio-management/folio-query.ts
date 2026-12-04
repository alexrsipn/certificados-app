import { ParamMap } from '@angular/router';
import { readOption, readPage, readText } from '../../../../shared/util/query-params';
import { FOLIO_STATUSES, FolioQuery } from '../../data/folio.model';

/** Filtros de P04 sin la paginación. El mapeo a la API vive en el repositorio `api`. */
export type FolioFilterValues = Omit<FolioQuery, 'page' | 'pageSize'>;

/** Consulta de P04 a partir de la URL; los valores inválidos se ignoran. */
export function readFolioQuery(params: ParamMap): FolioQuery {
  return {
    code: readText(params, 'code'),
    status: readOption(params, 'status', FOLIO_STATUSES),
    billingAccount: readText(params, 'billingAccount'),
    ...readPage(params),
  };
}

export function hasFolioFilters(query: FolioQuery): boolean {
  return !!(query.code || query.status || query.billingAccount);
}
