import { ParamMap } from '@angular/router';
import { readOption, readPage, readText } from '../../../../shared/util/query-params';
import { USER_ROLES, USER_STATUSES, UserQuery } from '../../data/user.model';

/** Filtros de P05 sin la paginación. TODO(FE-6): el mapeo a la API vive en el repositorio `api`. */
export type UserFilterValues = Omit<UserQuery, 'page' | 'pageSize'>;

/** Consulta de P05 a partir de la URL; los valores inválidos se ignoran. */
export function readUserQuery(params: ParamMap): UserQuery {
  return {
    search: readText(params, 'search'),
    role: readOption(params, 'role', USER_ROLES),
    status: readOption(params, 'status', USER_STATUSES),
    ...readPage(params),
  };
}

export function hasUserFilters(query: UserQuery): boolean {
  return !!(query.search || query.role || query.status);
}
