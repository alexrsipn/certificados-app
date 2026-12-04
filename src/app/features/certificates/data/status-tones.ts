import { BadgeTone } from '../../../shared/ui/status-badge/status-badge';
import { CertificateStatus } from './certificate.model';
import { FolioStatus } from './folio.model';

/** Tono de la insignia por estado de certificado (P01, P03). */
export const CERTIFICATE_STATUS_TONE: Readonly<Record<CertificateStatus, BadgeTone>> = {
  Activo: 'neutral',
  Inactivo: 'muted',
  Vencido: 'warning',
};

/** Tono de la insignia por estado de folio (P03, P04). */
export const FOLIO_STATUS_TONE: Readonly<Record<FolioStatus, BadgeTone>> = {
  Vigente: 'neutral',
  Reservado: 'outline',
  Utilizado: 'muted',
  'Robo / Extravío': 'danger',
  Caducado: 'warning',
};
