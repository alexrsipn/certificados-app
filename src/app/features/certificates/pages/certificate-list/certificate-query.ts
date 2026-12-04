import { ParamMap } from '@angular/router';
import { readIsoDate, readOption, readPage, readText } from '../../../../shared/util/query-params';
import { CERTIFICATE_STATUSES, CertificateQuery } from '../../data/certificate.model';

/** Filtros de P01 sin la paginación. TODO(FE-6): el mapeo a la API vive en el repositorio `api`. */
export type CertificateFilterValues = Omit<CertificateQuery, 'page' | 'pageSize'>;

/** Consulta de P01 a partir de la URL; los valores inválidos se ignoran. */
export function readCertificateQuery(params: ParamMap): CertificateQuery {
  return {
    id: readText(params, 'id'),
    promotion: readText(params, 'promotion'),
    type: readText(params, 'type'),
    status: readOption(params, 'status', CERTIFICATE_STATUSES),
    expiresBefore: readIsoDate(params, 'expiresBefore'),
    ...readPage(params),
  };
}

export function hasFilters(query: CertificateQuery): boolean {
  return !!(query.id || query.promotion || query.type || query.status || query.expiresBefore);
}
