import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
} from '@angular/core';
import { rxResource, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { PERMISSIONS } from '../../../../core/auth/permissions';
import { QueryMemory } from '../../../../core/layout/query-memory';
import { Page, PageQuery } from '../../../../core/pagination/page.model';
import { AppError } from '../../../../shared/models/app-error';
import { Button } from '../../../../shared/ui/button/button';
import { DataTable } from '../../../../shared/ui/data-table/data-table';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { PageHeader } from '../../../../shared/ui/page-header/page-header';
import { Paginator } from '../../../../shared/ui/paginator/paginator';
import { ToastService } from '../../../../shared/ui/toast/toast.service';
import { toQueryParams } from '../../../../shared/util/query-params';
import { CertificateFilters } from '../../components/certificate-filters/certificate-filters';
import { CertificateFormModal } from '../../components/certificate-form-modal/certificate-form-modal';
import { CertificateTable } from '../../components/certificate-table/certificate-table';
import { Certificate } from '../../data/certificate.model';
import { CertificatesRepository } from '../../data/certificates.repository';
import { CertificateFilterValues, hasFilters, readCertificateQuery } from './certificate-query';

/** P01 · Consultar certificados. Filtros y página viven en la URL. */
@Component({
  selector: 'app-certificate-list',
  imports: [
    Button,
    CertificateFilters,
    CertificateFormModal,
    CertificateTable,
    DataTable,
    EmptyState,
    HasPermissionDirective,
    PageHeader,
    Paginator,
  ],
  templateUrl: './certificate-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CertificateList {
  private readonly repository = inject(CertificatesRepository);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  protected readonly createPermission = PERMISSIONS.certificadosCrear;
  protected readonly creating = signal(false);
  protected readonly query = computed(() => readCertificateQuery(this.params()));
  protected readonly filtered = computed(() => hasFilters(this.query()));

  protected readonly types = rxResource({ stream: () => this.repository.types() });
  protected readonly page = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.repository.list(params),
  });

  /** Mientras recarga se conservan las filas anteriores bajo el indicador de la tabla. */
  protected readonly result = linkedSignal<
    Page<Certificate> | undefined,
    Page<Certificate> | undefined
  >({
    source: () => (this.page.hasValue() ? this.page.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });
  protected readonly typeOptions = computed(() =>
    this.types.hasValue() ? this.types.value() : [],
  );
  protected readonly errorMessage = computed(() => {
    const error = this.page.error();
    if (!error) return null;
    return error instanceof AppError ? error.message : 'No pudimos cargar los certificados.';
  });

  constructor() {
    const memory = inject(QueryMemory);
    // Una página fuera de rango (por ejemplo, desde un enlace viejo) lleva a la última.
    effect(() => {
      if (!this.page.hasValue()) return;
      const { items, total, page, pageSize } = this.page.value();
      if (items.length === 0 && total > 0 && page > 1) {
        const last = Math.ceil(total / pageSize);
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: toQueryParams({ ...this.query(), page: last }),
          replaceUrl: true,
        });
      }
    });
    effect(() => memory.remember('/certificados', toQueryParams({ ...this.query() })));
  }

  /** TODO(FE-4): suposición del plan: cerrar, avisar y abrir el detalle del nuevo certificado. */
  protected onCreated(certificate: Certificate): void {
    this.creating.set(false);
    this.toast.success(`Certificado ${certificate.id} generado.`);
    void this.router.navigate([certificate.id], { relativeTo: this.route });
  }

  protected search(filters: CertificateFilterValues): void {
    this.navigate({ ...filters, page: 1, pageSize: this.query().pageSize });
  }

  protected clear(): void {
    this.navigate({ page: 1, pageSize: this.query().pageSize });
  }

  protected changePage(page: PageQuery): void {
    this.navigate({ ...this.query(), ...page });
  }

  private navigate(query: CertificateFilterValues & PageQuery): void {
    const extras = { relativeTo: this.route, queryParams: toQueryParams({ ...query }) };
    // La misma búsqueda no cambia la URL: se vuelve a pedir solo la tabla.
    if (this.router.serializeUrl(this.router.createUrlTree([], extras)) === this.router.url) {
      this.page.reload();
      return;
    }
    void this.router.navigate([], extras);
  }
}
