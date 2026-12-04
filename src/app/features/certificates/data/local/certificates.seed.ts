import { roundMoney } from '../../../../shared/util/round-money';
import { Certificate } from '../certificate.model';
import { FOLIO_STATUSES, Folio, FolioStatus, countFolios } from '../folio.model';
import { certificateNumber, formatFolioCode } from './local-ids';

/**
 * Datos de desarrollo para el repositorio `local` (plan, sección 4.4). Ficticios.
 * Se eliminan al conectar el backend.
 *
 * Cubren: certificados en los 3 estados, uno sin folios, uno con folios en los 5 estados y uno
 * vencido. Los folios emitidos, `availableFolios`, `usedAmount` y `folioCounts` se derivan del
 * mismo lote para que siempre cuadren.
 */

interface SeedBatch {
  readonly amountPerFolio: number;
  readonly generatedAt: string;
  readonly counts: Partial<Record<FolioStatus, number>>;
}

type SeedCertificate = Omit<Certificate, 'availableFolios' | 'usedAmount' | 'folioCounts'> & {
  readonly batch?: SeedBatch;
};

const SEED: readonly SeedCertificate[] = [
  {
    id: 'CERT-000125',
    promotion: 'GEO Desarrollos',
    subpromotion: 'Valle Dorado',
    description: 'Certificado destinado al desarrollo Valle Dorado.',
    type: 'Constructora',
    expiresAt: '2027-12-31',
    validateAddress: true,
    totalAmount: 50000,
    authorizedRpts: ['Centro', 'Norte'],
    totalFolios: 40,
    status: 'Activo',
    createdAt: '2026-09-05T10:00:00-06:00',
    createdBy: 'Ana López Ramírez',
    batch: {
      amountPerFolio: 500,
      generatedAt: '2026-09-06T09:30:00-06:00',
      counts: { Vigente: 10, Reservado: 3, Utilizado: 6, 'Robo / Extravío': 2, Caducado: 3 },
    },
  },
  {
    id: 'CERT-000126',
    promotion: 'ARA',
    subpromotion: 'Los Olivos',
    description: 'Beneficio de temporada para clientes de Los Olivos.',
    type: 'Constructora',
    expiresAt: '2027-12-31',
    validateAddress: true,
    totalAmount: 30000,
    authorizedRpts: ['Centro'],
    totalFolios: 30,
    status: 'Activo',
    createdAt: '2026-10-02T12:15:00-06:00',
    createdBy: 'Ángel Reyes Soto',
  },
  {
    id: 'CERT-000127',
    promotion: 'Buen Fin',
    subpromotion: 'Nacional',
    description: 'Promoción nacional de temporada Buen Fin.',
    type: 'Retail',
    expiresAt: '2027-11-30',
    validateAddress: false,
    totalAmount: 15000,
    authorizedRpts: ['Nacional'],
    totalFolios: 50,
    status: 'Activo',
    createdAt: '2026-10-20T09:00:00-06:00',
    createdBy: 'Ana López Ramírez',
    batch: {
      amountPerFolio: 250,
      generatedAt: '2026-10-21T11:00:00-06:00',
      counts: { Vigente: 8, Utilizado: 4 },
    },
  },
  {
    id: 'CERT-000128',
    promotion: 'Casa Nativa',
    subpromotion: 'Etapa II',
    description: 'Incentivo de apertura para la segunda etapa.',
    type: 'Inmobiliaria',
    expiresAt: '2027-08-15',
    validateAddress: true,
    totalAmount: 24000,
    authorizedRpts: ['Occidente', 'Centro'],
    totalFolios: 20,
    status: 'Inactivo',
    createdAt: '2026-09-12T16:40:00-06:00',
    createdBy: 'Ricardo Flores Pérez',
    batch: {
      amountPerFolio: 1000,
      generatedAt: '2026-09-13T10:10:00-06:00',
      counts: { Utilizado: 3, Caducado: 2 },
    },
  },
  {
    id: 'CERT-000129',
    promotion: 'Primavera 26',
    subpromotion: 'Zona Centro',
    description: 'Certificado promocional para campaña de primavera.',
    type: 'Retail',
    expiresAt: '2025-12-31',
    validateAddress: false,
    totalAmount: 3000,
    authorizedRpts: ['Centro'],
    totalFolios: 15,
    status: 'Vencido',
    createdAt: '2025-03-01T08:30:00-06:00',
    createdBy: 'Ana López Ramírez',
    batch: {
      amountPerFolio: 125.5,
      generatedAt: '2025-03-02T09:00:00-06:00',
      counts: { Vigente: 2, Caducado: 6 },
    },
  },
  {
    id: 'CERT-000130',
    promotion: 'Mantenimiento Plus',
    subpromotion: 'Bajío',
    description: 'Servicio de mantenimiento para clientes de la región Bajío.',
    type: 'Servicios',
    expiresAt: '2027-01-31',
    validateAddress: false,
    totalAmount: 10000,
    authorizedRpts: ['Bajío'],
    totalFolios: 25,
    status: 'Activo',
    createdAt: '2026-11-25T13:20:00-06:00',
    createdBy: 'Ángel Reyes Soto',
  },
];

function buildFolios(): Folio[] {
  const folios: Folio[] = [];
  let sequence = 0;
  for (const certificate of SEED) {
    const batch = certificate.batch;
    if (!batch) continue;
    for (const status of FOLIO_STATUSES) {
      for (let index = 0; index < (batch.counts[status] ?? 0); index++) {
        sequence++;
        folios.push({
          code: formatFolioCode(certificateNumber(certificate.id), sequence),
          certificateId: certificate.id,
          amount: batch.amountPerFolio,
          promotion: certificate.promotion,
          subpromotion: certificate.subpromotion,
          status,
          generatedAt: batch.generatedAt,
          ...redemptionData(status, sequence),
        });
      }
    }
  }
  return folios;
}

/** Billing Account y No. SR ficticios para folios reservados o utilizados. */
function redemptionData(status: FolioStatus, sequence: number): Partial<Folio> {
  const billingAccount = `BA-${100000 + sequence}`;
  if (status === 'Reservado') return { billingAccount };
  if (status === 'Utilizado') {
    const day = String((sequence % 28) + 1).padStart(2, '0');
    return {
      billingAccount,
      srNumber: `SR-${String(sequence).padStart(6, '0')}`,
      redeemedAt: `2026-11-${day}T12:00:00-06:00`,
    };
  }
  return {};
}

export const FOLIOS_SEED: readonly Folio[] = buildFolios();

export const CERTIFICATES_SEED: readonly Certificate[] = SEED.map(({ batch: _batch, ...data }) => {
  const folios = FOLIOS_SEED.filter((folio) => folio.certificateId === data.id);
  return {
    ...data,
    availableFolios: data.totalFolios - folios.length,
    usedAmount: roundMoney(folios.reduce((sum, folio) => sum + folio.amount, 0)),
    folioCounts: countFolios(folios),
  };
});
