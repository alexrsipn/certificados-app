import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { QueryMemory } from '../../../../core/layout/query-memory';
import { PERMISSIONS } from '../../../../core/auth/permissions';
import { SessionStore } from '../../../../core/auth/session.store';
import { AppError } from '../../../../shared/models/app-error';
import { Button } from '../../../../shared/ui/button/button';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { PageHeader } from '../../../../shared/ui/page-header/page-header';
import { CertificateSummary } from '../../components/certificate-summary/certificate-summary';
import { Certificate, issuedFolios } from '../../data/certificate.model';
import { CertificatesRepository } from '../../data/certificates.repository';

export interface FolioAction {
  readonly label: 'Generar folios' | 'Administrar folios' | 'Ver folios';
  /** Motivo por el que no se puede entrar a P04; `null` si está disponible. */
  readonly blocked: string | null;
}

/** P03 · Detalle de certificado. */
@Component({
  selector: 'app-certificate-detail',
  imports: [Button, CertificateSummary, DatePipe, EmptyState, PageHeader, RouterLink],
  templateUrl: './certificate-detail.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CertificateDetail {
  private readonly repository = inject(CertificatesRepository);
  private readonly session = inject(SessionStore);
  /** Búsqueda con la que se llegó desde P01. */
  protected readonly listParams = inject(QueryMemory).get('/certificados') ?? {};
  private readonly params = toSignal(inject(ActivatedRoute).paramMap, { requireSync: true });

  protected readonly detail = rxResource({
    params: () => this.params().get('id') ?? '',
    stream: ({ params }) => this.repository.getById(params),
  });
  protected readonly certificate = computed(() =>
    this.detail.hasValue() ? this.detail.value() : undefined,
  );
  protected readonly errorMessage = computed(() => {
    const error = this.detail.error();
    if (!error) return null;
    return error instanceof AppError ? error.message : 'No pudimos cargar el certificado.';
  });

  protected readonly action = computed(() => {
    const certificate = this.certificate();
    return certificate ? this.folioAction(certificate) : null;
  });

  private folioAction(certificate: Certificate): FolioAction | null {
    const canManage = this.session.canAny([
      PERMISSIONS.foliosGenerar,
      PERMISSIONS.foliosAdministrar,
    ]);
    if (!canManage) {
      // TODO(FE-3): el draft no define este botón para USUARIO; se asume consulta en P04.
      return this.session.can(PERMISSIONS.foliosConsultar)
        ? { label: 'Ver folios', blocked: null }
        : null;
    }
    if (issuedFolios(certificate) > 0) return { label: 'Administrar folios', blocked: null };
    return {
      label: 'Generar folios',
      blocked:
        certificate.status === 'Activo'
          ? null
          : `No se pueden generar folios: el certificado está ${certificate.status}.`,
    };
  }
}
