import { PageQuery } from '../../../core/pagination/page.model';
import { roundMoney } from '../../../shared/util/round-money';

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
  totalFolios: number;
  availableFolios: number;
  /**
   * Folios reservados. Siempre 0 en el prototipo, pero es funcionalidad real a futuro.
   * Pendiente confirmar con backend si `availableFolios` ya los descuenta (se asume que sí).
   */
  reservedFolios: number;
  usedAmount: number;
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

export interface CertificateQuery extends PageQuery {
  /** Busca por ID, promoción o subpromoción. */
  readonly search?: string;
  readonly type?: string;
  readonly status?: CertificateStatus;
}

/** Monto disponible = total − usado (nunca negativo). */
export function availableAmount(certificate: Certificate): number {
  return Math.max(0, roundMoney(certificate.totalAmount - certificate.usedAmount));
}

/** Folios aplicados = total − disponibles − reservados. */
export function appliedFolios(certificate: Certificate): number {
  return Math.max(
    0,
    certificate.totalFolios - certificate.availableFolios - certificate.reservedFolios,
  );
}
