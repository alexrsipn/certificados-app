import { BadgeTone } from '../../../shared/ui/status-badge/status-badge';
import { CertificateStatus } from './certificate.model';
import { FolioStatus } from './folio.model';

/** Tono de la insignia por estado de certificado (P01, P03). */
export const CERTIFICATE_STATUS_TONE: Readonly<Record<CertificateStatus, BadgeTone>> = {
  Activo: 'active',
  Inactivo: 'muted',
  Vencido: 'muted',
};

/** Tono de la insignia por estado de folio (P03, P04). */
export const FOLIO_STATUS_TONE: Readonly<Record<FolioStatus, BadgeTone>> = {
  Vigente: 'active',
  Reservado: 'reserved',
  Utilizado: 'used',
  'Robo / Extravío': 'danger',
  Caducado: 'muted',
};

/** Color de la barra por estado en la distribución de P03 (plan §11.3 #7). */
export const FOLIO_STATUS_BAR: Readonly<Record<FolioStatus, string>> = {
  Vigente: 'bg-brand-turquoise',
  Reservado: 'bg-brand-orange',
  Utilizado: 'bg-brand-magenta',
  'Robo / Extravío': 'bg-danger',
  Caducado: 'bg-brand-gray',
};
