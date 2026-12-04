export const FOLIO_STATUSES = ['Vigente', 'Robo / Extravío', 'Caducado'] as const;
export type FolioStatus = (typeof FOLIO_STATUSES)[number];

/** Estados a los que se puede mover un folio desde las acciones masivas. */
export type FolioStatusChange = Exclude<FolioStatus, 'Vigente'>;

export interface Folio {
  /** `FOL-<númeroCertificado>-NNNNNN`. La secuencia es global entre certificados. */
  code: string;
  certificateId: string;
  amount: number;
  promotion: string;
  subpromotion: string;
  status: FolioStatus;
  /** ISO 8601. */
  generatedAt: string;
}

export interface FolioBatchRequest {
  quantity: number;
  amountPerFolio: number;
}
