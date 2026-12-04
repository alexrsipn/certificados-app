import { PageQuery } from '../../../core/pagination/page.model';
import { roundMoney } from '../../../shared/util/round-money';
import { FolioCounts } from './folio.model';

/** Tipos disponibles en el formulario. El filtro del listado se alimenta de los datos (`types()`). */
export const CERTIFICATE_TYPES = [
  'Constructora',
  'Retail',
  'Inmobiliaria',
  'Servicios',
  'Otro',
] as const;

export const CERTIFICATE_STATUSES = ['Activo', 'Inactivo', 'Vencido'] as const;
export type CertificateStatus = (typeof CERTIFICATE_STATUSES)[number];

export interface Certificate {
  /** `CERT-NNNNNN`. Lo asigna el servidor. */
  id: string;
  promotion: string;
  subpromotion: string;
  description: string;
  type: string;
  /** Fecha `yyyy-MM-dd`. */
  expiresAt: string;
  validateAddress: boolean;
  totalAmount: number;
  authorizedRpts: string[];
  /** Folios autorizados. */
  totalFolios: number;
  /** Folios por emitir = autorizados − emitidos (documento base 7.3). */
  availableFolios: number;
  /**
   * Monto ya comprometido. Como en el prototipo, se suma al generar folios.
   * TODO(BASE-4): el modelo de saldo (descontar al emitir o al redimir) sigue pendiente.
   */
  usedAmount: number;
  /** Folios emitidos por estado, para la distribución de P03. */
  folioCounts: FolioCounts;
  /** ISO 8601. Lo asigna el servidor. */
  createdAt: string;
  /** Nombre visible de quien creó el certificado ("Creado el … por …"). */
  createdBy: string;
  status: CertificateStatus;
}

/** Datos que captura el usuario al crear un certificado. El resto lo calcula el servidor. */
export type CertificateDraft = Pick<
  Certificate,
  | 'promotion'
  | 'subpromotion'
  | 'description'
  | 'type'
  | 'expiresAt'
  | 'validateAddress'
  | 'totalAmount'
  | 'authorizedRpts'
  | 'totalFolios'
>;

/**
 * Filtros de P01 (draft v02): campos separados.
 * TODO(FE-6): la API propuesta usa un solo `search`; el repositorio `api` hará el mapeo de nombres
 * cuando exista el contrato.
 */
export interface CertificateQuery extends PageQuery {
  /** ID del certificado (coincidencia parcial). */
  readonly id?: string;
  /** Coincide con la promoción o la subpromoción (campo "Promoción/Subpromoción"). */
  readonly promotion?: string;
  readonly type?: string;
  readonly status?: CertificateStatus;
  /** "Caducidad hasta", `yyyy-MM-dd`, inclusivo: `expiresAt <= expiresBefore`. */
  readonly expiresBefore?: string;
}

/** Monto disponible = total − usado (nunca negativo). */
export function availableAmount(certificate: Certificate): number {
  return Math.max(0, roundMoney(certificate.totalAmount - certificate.usedAmount));
}

/** Folios emitidos = autorizados − por emitir (nunca negativo). */
export function issuedFolios(certificate: Certificate): number {
  return Math.max(0, certificate.totalFolios - certificate.availableFolios);
}
