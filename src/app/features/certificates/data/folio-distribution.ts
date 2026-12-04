import { FOLIO_STATUSES, FolioCounts, FolioStatus } from './folio.model';

export interface FolioShare {
  readonly status: FolioStatus;
  readonly count: number;
  /** Porcentaje (0–100) sobre los folios emitidos. */
  readonly percent: number;
}

/** Distribución de P03: los 5 estados, siempre y en el mismo orden. */
export function folioDistribution(counts: FolioCounts): FolioShare[] {
  const total = FOLIO_STATUSES.reduce((sum, status) => sum + counts[status], 0);
  return FOLIO_STATUSES.map((status) => ({
    status,
    count: counts[status],
    percent: total ? (counts[status] / total) * 100 : 0,
  }));
}
