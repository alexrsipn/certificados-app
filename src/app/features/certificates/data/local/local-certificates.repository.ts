import { Injectable } from '@angular/core';
import { Observable, defer, of } from 'rxjs';
import { Page } from '../../../../core/pagination/page.model';
import { paginate } from '../../../../core/pagination/paginate';
import { AppError } from '../../../../shared/models/app-error';
import { normalizeText } from '../../../../shared/util/text';
import { roundMoney } from '../../../../shared/util/round-money';
import { Certificate, CertificateDraft, CertificateQuery } from '../certificate.model';
import { resolveInitialStatus, validateCertificateDraft } from '../certificate.rules';
import { CertificatesRepository } from '../certificates.repository';
import { validateFolioBatch, batchTotal } from '../folio-batch.rules';
import { validateFolioStatusChange } from '../folio-status.rules';
import {
  Folio,
  FolioBatchRequest,
  FolioQuery,
  FolioStatusChange,
  countFolios,
} from '../folio.model';
import { CERTIFICATES_SEED, FOLIOS_SEED } from './certificates.seed';
import {
  CERTIFICATE_SEQUENCE_START,
  certificateNumber,
  formatCertificateId,
  formatFolioCode,
  trailingNumber,
} from './local-ids';

const NOT_FOUND_MESSAGE = 'No se encontró el certificado seleccionado.';

/**
 * Autor de los certificados creados con el repositorio `local`.
 * TODO(FE-1): con la sesión real (Fase 1) el servidor toma el usuario autenticado.
 */
export const LOCAL_ACTOR = 'Usuario local';

/**
 * Repositorio en memoria para desarrollar sin backend. El estado se reinicia al recargar y
 * nunca es fuente de verdad. Se retira al conectar la API (ver `app.config.ts`).
 */
@Injectable()
export class LocalCertificatesRepository extends CertificatesRepository {
  private certificates: Certificate[] = CERTIFICATES_SEED.map(copyCertificate);
  private folios: Folio[] = FOLIOS_SEED.map((folio) => ({ ...folio }));
  private folioSequence = FOLIOS_SEED.reduce(
    (max, folio) => Math.max(max, trailingNumber(folio.code)),
    0,
  );

  list(query: CertificateQuery): Observable<Page<Certificate>> {
    return defer(() => {
      const matches = filterCertificates(this.certificates, query);
      const page = paginate(matches, query);
      return of({ ...page, items: page.items.map((item) => this.toResult(item)) });
    });
  }

  types(): Observable<string[]> {
    return defer(() =>
      of(
        [...new Set(this.certificates.map((item) => item.type))].sort((a, b) =>
          a.localeCompare(b, 'es'),
        ),
      ),
    );
  }

  getById(id: string): Observable<Certificate | null> {
    return defer(() => {
      const found = this.certificates.find((item) => item.id === id);
      return of(found ? this.toResult(found) : null);
    });
  }

  create(draft: CertificateDraft): Observable<Certificate> {
    return defer(() => {
      const error = validateCertificateDraft(draft);
      if (error) throw new AppError(error);

      const highest = this.certificates.reduce(
        (max, item) => Math.max(max, trailingNumber(item.id)),
        CERTIFICATE_SEQUENCE_START,
      );
      const created: Certificate = {
        id: formatCertificateId(highest + 1),
        promotion: draft.promotion.trim(),
        subpromotion: draft.subpromotion.trim(),
        description: draft.description.trim(),
        type: draft.type,
        expiresAt: draft.expiresAt,
        validateAddress: draft.validateAddress,
        totalAmount: roundMoney(draft.totalAmount),
        authorizedRpts: [...draft.authorizedRpts],
        totalFolios: draft.totalFolios,
        availableFolios: draft.totalFolios,
        usedAmount: 0,
        folioCounts: countFolios([]),
        createdAt: new Date().toISOString(),
        createdBy: LOCAL_ACTOR,
        status: resolveInitialStatus(draft.expiresAt),
      };
      this.certificates = [...this.certificates, created];
      return of(this.toResult(created));
    });
  }

  listFolios(certificateId: string, query: FolioQuery): Observable<Page<Folio>> {
    return defer(() => of(paginate(filterFolios(this.foliosOf(certificateId), query), query)));
  }

  listAllFolios(certificateId: string): Observable<Folio[]> {
    return defer(() => of(this.foliosOf(certificateId)));
  }

  generateFolios(certificateId: string, request: FolioBatchRequest): Observable<Folio[]> {
    return defer(() => {
      const certificate = this.certificates.find((item) => item.id === certificateId);
      if (!certificate) throw new AppError(NOT_FOUND_MESSAGE);
      const error = validateFolioBatch(certificate, request);
      if (error) throw new AppError(error.message);

      const amount = roundMoney(request.amountPerFolio);
      const number = certificateNumber(certificate.id);
      const generatedAt = new Date().toISOString();
      const generated: Folio[] = Array.from({ length: request.quantity }, () => ({
        code: formatFolioCode(number, ++this.folioSequence),
        certificateId: certificate.id,
        amount,
        promotion: certificate.promotion,
        subpromotion: certificate.subpromotion,
        status: 'Vigente',
        generatedAt,
      }));

      certificate.availableFolios -= request.quantity;
      certificate.usedAmount = roundMoney(certificate.usedAmount + batchTotal(request));
      this.folios = [...this.folios, ...generated];
      return of(generated.map((folio) => ({ ...folio })));
    });
  }

  updateFolioStatus(
    certificateId: string,
    codes: readonly string[],
    status: FolioStatusChange,
  ): Observable<void> {
    return defer(() => {
      if (!this.certificates.some((item) => item.id === certificateId)) {
        throw new AppError(NOT_FOUND_MESSAGE);
      }
      const error = validateFolioStatusChange(this.foliosOf(certificateId), codes);
      if (error) throw new AppError(error);

      // TODO(BASE-4): falta definir si un folio Robo / Extravío o Caducado libera su monto.
      const selected = new Set(codes);
      this.folios = this.folios.map((folio) =>
        folio.certificateId === certificateId && selected.has(folio.code)
          ? { ...folio, status }
          : folio,
      );
      return of(undefined);
    });
  }

  private foliosOf(certificateId: string): Folio[] {
    return this.folios
      .filter((folio) => folio.certificateId === certificateId)
      .map((folio) => ({ ...folio }));
  }

  /** Copia para el llamador con `folioCounts` derivado de los folios en memoria. */
  private toResult(certificate: Certificate): Certificate {
    return {
      ...copyCertificate(certificate),
      folioCounts: countFolios(this.folios.filter((f) => f.certificateId === certificate.id)),
    };
  }
}

function copyCertificate(certificate: Certificate): Certificate {
  return {
    ...certificate,
    authorizedRpts: [...certificate.authorizedRpts],
    folioCounts: { ...certificate.folioCounts },
  };
}

function includesText(value: string, search: string): boolean {
  return normalizeText(value).includes(search);
}

function filterCertificates(items: readonly Certificate[], query: CertificateQuery): Certificate[] {
  const id = normalizeText(query.id ?? '');
  const promotion = normalizeText(query.promotion ?? '');
  return items.filter((item) => {
    if (id && !includesText(item.id, id)) return false;
    if (
      promotion &&
      !includesText(item.promotion, promotion) &&
      !includesText(item.subpromotion, promotion)
    ) {
      return false;
    }
    if (query.type && item.type !== query.type) return false;
    if (query.status && item.status !== query.status) return false;
    if (query.expiresBefore && item.expiresAt > query.expiresBefore) return false;
    return true;
  });
}

function filterFolios(items: readonly Folio[], query: FolioQuery): Folio[] {
  const code = normalizeText(query.code ?? '');
  const billingAccount = normalizeText(query.billingAccount ?? '');
  return items.filter((folio) => {
    if (code && !includesText(folio.code, code)) return false;
    if (query.status && folio.status !== query.status) return false;
    if (billingAccount && !includesText(folio.billingAccount ?? '', billingAccount)) return false;
    return true;
  });
}
