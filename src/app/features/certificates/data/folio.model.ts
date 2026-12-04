import { PageQuery } from '../../../core/pagination/page.model';

/** Estados del folio (draft v02 y documento base 7.1). */
export const FOLIO_STATUSES = [
  'Vigente',
  'Reservado',
  'Utilizado',
  'Robo / Extravío',
  'Caducado',
] as const;
export type FolioStatus = (typeof FOLIO_STATUSES)[number];

/**
 * Estados a los que el portal puede mover un folio desde las acciones masivas.
 * `Reservado` y `Utilizado` solo los asignan los servicios de redención (OIC).
 */
export type FolioStatusChange = Extract<FolioStatus, 'Robo / Extravío' | 'Caducado'>;

export interface Folio {
  /** `FOL-<númeroCertificado>-NNNNNN`. Lo asigna el servidor. */
  code: string;
  certificateId: string;
  amount: number;
  promotion: string;
  subpromotion: string;
  status: FolioStatus;
  /** ISO 8601. */
  generatedAt: string;
  /** ISO 8601. Solo en folios `Utilizado`. */
  redeemedAt?: string;
  /** Cuenta que reservó o redimió el folio. */
  billingAccount?: string;
  /** No. SR de la redención. */
  srNumber?: string;
}

export interface FolioBatchRequest {
  quantity: number;
  amountPerFolio: number;
}

/** Folios del certificado por estado (distribución de P03). */
export type FolioCounts = Readonly<Record<FolioStatus, number>>;

export interface FolioQuery extends PageQuery {
  /** Código de folio (coincidencia parcial). */
  readonly code?: string;
  readonly status?: FolioStatus;
  /** Billing Account (coincidencia parcial). */
  readonly billingAccount?: string;
}

export function emptyFolioCounts(): FolioCounts {
  return {
    Vigente: 0,
    Reservado: 0,
    Utilizado: 0,
    'Robo / Extravío': 0,
    Caducado: 0,
  };
}

export function countFolios(folios: readonly Pick<Folio, 'status'>[]): FolioCounts {
  const counts: Record<FolioStatus, number> = { ...emptyFolioCounts() };
  for (const folio of folios) counts[folio.status]++;
  return counts;
}
