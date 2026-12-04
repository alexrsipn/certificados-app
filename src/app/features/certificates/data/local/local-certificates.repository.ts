import { Injectable } from '@angular/core';
import { Observable, defer, of } from 'rxjs';
import { Page, PageQuery } from '../../../../core/pagination/page.model';
import { paginate } from '../../../../core/pagination/paginate';
import { AppError } from '../../../../shared/models/app-error';
import { normalizeText } from '../../../../shared/util/text';
import { roundMoney } from '../../../../shared/util/round-money';
import { Certificate, CertificateDraft, CertificateQuery } from '../certificate.model';
import { resolveInitialStatus, validateCertificateDraft } from '../certificate.rules';
import { CertificatesRepository } from '../certificates.repository';
import { validateFolioBatch, batchTotal } from '../folio-batch.rules';
import { Folio, FolioBatchRequest, FolioStatusChange } from '../folio.model';
import { CERTIFICATES_SEED } from './certificates.seed';
import {
  CERTIFICATE_SEQUENCE_START,
  certificateNumber,
  formatCertificateId,
  formatFolioCode,
  trailingNumber,
} from './local-ids';

const NOT_FOUND_MESSAGE = 'No se encontró el certificado seleccionado.';

/**
 * Repositorio en memoria para desarrollar sin backend. El estado se reinicia al recargar y
 * nunca es fuente de verdad. Se retira al conectar la API (ver `app.config.ts`).
 */
@Injectable()
export class LocalCertificatesRepository extends CertificatesRepository {
  private certificates: Certificate[] = CERTIFICATES_SEED.map(copyCertificate);
  private folios: Folio[] = [];
  private folioSequence = 0;

  list(query: CertificateQuery): Observable<Page<Certificate>> {
    return defer(() => {
      const matches = filterCertificates(this.certificates, query);
      const page = paginate(matches, query);
      return of({ ...page, items: page.items.map(copyCertificate) });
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
      return of(found ? copyCertificate(found) : null);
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
        reservedFolios: 0,
        usedAmount: 0,
        status: resolveInitialStatus(draft.expiresAt),
      };
      this.certificates = [...this.certificates, created];
      return of(copyCertificate(created));
    });
  }

  listFolios(certificateId: string, query: PageQuery): Observable<Page<Folio>> {
    return defer(() => of(paginate(this.foliosOf(certificateId), query)));
  }

  listAllFolios(certificateId: string): Observable<Folio[]> {
    return defer(() => of(this.foliosOf(certificateId)));
  }

  generateFolios(certificateId: string, request: FolioBatchRequest): Observable<Folio[]> {
    return defer(() => {
      const certificate = this.certificates.find((item) => item.id === certificateId);
      if (!certificate) throw new AppError(NOT_FOUND_MESSAGE);
      const error = validateFolioBatch(certificate, request);
      if (error) throw new AppError(error);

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

  updateFolioStatus(codes: string[], status: FolioStatusChange): Observable<void> {
    return defer(() => {
      const selected = new Set(codes);
      this.folios = this.folios.map((folio) =>
        selected.has(folio.code) ? { ...folio, status } : folio,
      );
      return of(undefined);
    });
  }

  private foliosOf(certificateId: string): Folio[] {
    return this.folios
      .filter((folio) => folio.certificateId === certificateId)
      .map((folio) => ({ ...folio }));
  }
}

function copyCertificate(certificate: Certificate): Certificate {
  return { ...certificate, authorizedRpts: [...certificate.authorizedRpts] };
}

function filterCertificates(items: readonly Certificate[], query: CertificateQuery): Certificate[] {
  const search = normalizeText(query.search ?? '');
  return items.filter((item) => {
    if (query.type && item.type !== query.type) return false;
    if (query.status && item.status !== query.status) return false;
    if (!search) return true;
    return [item.id, item.promotion, item.subpromotion].some((field) =>
      normalizeText(field).includes(search),
    );
  });
}
