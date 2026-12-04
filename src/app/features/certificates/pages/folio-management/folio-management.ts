import { DatePipe, DecimalPipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { rxResource, takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { PERMISSIONS } from '../../../../core/auth/permissions';
import { SessionStore } from '../../../../core/auth/session.store';
import { Page, PageQuery } from '../../../../core/pagination/page.model';
import { MxnPipe } from '../../../../shared/pipes/mxn.pipe';
import { AppError } from '../../../../shared/models/app-error';
import { Button } from '../../../../shared/ui/button/button';
import { ConfirmDialog } from '../../../../shared/ui/confirm-dialog/confirm-dialog';
import { DataTable } from '../../../../shared/ui/data-table/data-table';
import { EmptyState } from '../../../../shared/ui/empty-state/empty-state';
import { MetricCard } from '../../../../shared/ui/metric-card/metric-card';
import { Modal } from '../../../../shared/ui/modal/modal';
import { PageHeader } from '../../../../shared/ui/page-header/page-header';
import { Paginator } from '../../../../shared/ui/paginator/paginator';
import { StatusBadge } from '../../../../shared/ui/status-badge/status-badge';
import { ToastService } from '../../../../shared/ui/toast/toast.service';
import { roundMoney } from '../../../../shared/util/round-money';
import { toQueryParams } from '../../../../shared/util/query-params';
import { FolioBatchForm } from '../../components/folio-batch-form/folio-batch-form';
import { FolioFilters } from '../../components/folio-filters/folio-filters';
import { FolioTable, FolioToggle } from '../../components/folio-table/folio-table';
import { Certificate, availableAmount, issuedFolios } from '../../data/certificate.model';
import { CertificatesRepository } from '../../data/certificates.repository';
import { canIssueFolios, issueMoreBlocker } from '../../data/folio-batch.rules';
import { Folio, FolioBatchRequest, FolioStatusChange } from '../../data/folio.model';
import { folioCountLabel, folioStatusConfirmation } from '../../data/folio-status.rules';
import { CERTIFICATE_STATUS_TONE } from '../../data/status-tones';
import { FolioExportService } from '../../services/folio-export.service';
import { FolioFilterValues, hasFolioFilters, readFolioQuery } from './folio-query';
import { effectiveSelection, toggleAll, toggleCode } from './folio-selection';

/** `generate`: sin folios y con permiso; `manage`: con folios; `empty`: sin folios, solo consulta. */
export type FolioMode = 'generate' | 'manage' | 'empty';

/** Hasta cuántos folios se listan completos en la confirmación; con más, una muestra. */
const CONFIRM_LIST_LIMIT = 5;
const CONFIRM_SAMPLE = 3;

/** A dónde va el foco cuando termina una acción (el botón que la abrió puede ya no estar). */
type FocusTarget = 'selection' | 'results';

/** Textos de cada acción masiva. TODO(FE-8): por confirmar con producto. */
const STATUS_ACTIONS: Readonly<
  Record<FolioStatusChange, { readonly title: string; readonly confirm: string }>
> = {
  'Robo / Extravío': { title: 'Marcar como Robo / Extravío', confirm: 'Marcar Robo / Extravío' },
  Caducado: { title: 'Caducar folios', confirm: 'Caducar' },
};

/**
 * P04 · Gestión de folios (`/certificados/:id/folios`). El modo sale del certificado: sin folios
 * se genera el primer lote; con folios se consultan, se marcan y se exportan. Filtros y página
 * viven en la URL.
 */
@Component({
  selector: 'app-folio-management',
  imports: [
    Button,
    ConfirmDialog,
    DataTable,
    DatePipe,
    DecimalPipe,
    EmptyState,
    FolioBatchForm,
    FolioFilters,
    FolioTable,
    HasPermissionDirective,
    MetricCard,
    Modal,
    MxnPipe,
    PageHeader,
    Paginator,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './folio-management.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FolioManagement {
  private readonly repository = inject(CertificatesRepository);
  private readonly exporter = inject(FolioExportService);
  private readonly session = inject(SessionStore);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly paramMap = toSignal(this.route.paramMap, { requireSync: true });
  private readonly queryParamMap = toSignal(this.route.queryParamMap, { requireSync: true });

  protected readonly permissions = PERMISSIONS;
  protected readonly statusTones = CERTIFICATE_STATUS_TONE;
  protected readonly certificateId = computed(() => this.paramMap().get('id') ?? '');
  protected readonly query = computed(() => readFolioQuery(this.queryParamMap()));
  protected readonly filtered = computed(() => hasFolioFilters(this.query()));

  // --- Certificado -------------------------------------------------------------------------
  protected readonly detail = rxResource({
    params: () => this.certificateId(),
    stream: ({ params }) => this.repository.getById(params),
  });
  /** Se conserva durante las recargas para no desmontar la página (ni el modal abierto). */
  protected readonly certificate = linkedSignal<
    Certificate | null | undefined,
    Certificate | null | undefined
  >({
    source: () => (this.detail.hasValue() ? this.detail.value() : undefined),
    computation: (next, previous) => (next === undefined ? previous?.value : next),
  });
  protected readonly detailError = computed(() => {
    const error = this.detail.error();
    if (!error) return null;
    return error instanceof AppError ? error.message : 'No pudimos cargar el certificado.';
  });

  protected readonly mode = computed<FolioMode | null>(() => {
    const certificate = this.certificate();
    if (!certificate) return null;
    if (issuedFolios(certificate) > 0) return 'manage';
    return this.session.can(PERMISSIONS.foliosGenerar) ? 'generate' : 'empty';
  });
  protected readonly issued = computed(() => {
    const certificate = this.certificate();
    return certificate ? issuedFolios(certificate) : 0;
  });
  protected readonly balance = computed(() => {
    const certificate = this.certificate();
    return certificate ? availableAmount(certificate) : 0;
  });
  /** "Emitir folios adicionales": con folios emitidos y aún con folios y saldo por emitir. */
  protected readonly canIssueMore = computed(() => {
    const certificate = this.certificate();
    return (
      this.mode() === 'manage' &&
      !!certificate &&
      canIssueFolios(certificate) &&
      this.session.can(PERMISSIONS.foliosGenerar)
    );
  });
  /** Con permiso de emitir pero sin poder hacerlo: el motivo junto al botón deshabilitado. */
  protected readonly issueMoreReason = computed(() => {
    const certificate = this.certificate();
    if (this.mode() !== 'manage' || !certificate) return null;
    if (!this.session.can(PERMISSIONS.foliosGenerar)) return null;
    return issueMoreBlocker(certificate);
  });
  protected readonly canAdminister = computed(() =>
    this.session.can(PERMISSIONS.foliosAdministrar),
  );

  // --- Folios (modo Administrar) ----------------------------------------------------------
  protected readonly page = rxResource({
    params: () =>
      this.mode() === 'manage' ? { id: this.certificateId(), query: this.query() } : undefined,
    stream: ({ params }) => this.repository.listFolios(params.id, params.query),
  });
  /** Mientras recarga se conservan las filas anteriores bajo el indicador de la tabla. */
  protected readonly result = linkedSignal<Page<Folio> | undefined, Page<Folio> | undefined>({
    source: () => (this.page.hasValue() ? this.page.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });
  protected readonly pageError = computed(() => {
    const error = this.page.error();
    if (!error) return null;
    return error instanceof AppError ? error.message : 'No pudimos cargar los folios.';
  });

  /** Selección de la página visible (FE-9); se vacía al cambiar de filtro o de página. */
  protected readonly selection = linkedSignal<unknown, ReadonlySet<string>>({
    source: () => this.query(),
    computation: () => new Set<string>(),
  });
  protected readonly selectedCodes = computed(() =>
    effectiveSelection(this.selection(), this.result()?.items ?? []),
  );
  /** Monto de los folios seleccionados, para la confirmación. */
  protected readonly selectedAmount = computed(() => {
    const codes = new Set(this.selectedCodes());
    const items = this.result()?.items ?? [];
    return roundMoney(
      items.filter((folio) => codes.has(folio.code)).reduce((sum, folio) => sum + folio.amount, 0),
    );
  });
  /** Códigos que se muestran en la confirmación: todos hasta 5, o una muestra y "N más". */
  protected readonly confirmCodes = computed(() => {
    const codes = this.selectedCodes();
    const shown = codes.length <= CONFIRM_LIST_LIMIT ? codes : codes.slice(0, CONFIRM_SAMPLE);
    return { shown, rest: codes.length - shown.length };
  });
  /** Folios del último lote, marcados en la tabla como nuevos. */
  protected readonly recentCodes = signal<ReadonlySet<string>>(new Set());

  // --- Acciones ---------------------------------------------------------------------------
  protected readonly issuing = signal(false);
  protected readonly generating = signal(false);
  protected readonly generateError = signal<string | null>(null);
  protected readonly pendingStatus = signal<FolioStatusChange | null>(null);
  protected readonly updating = signal(false);
  protected readonly exporting = signal(false);
  protected readonly statusActions = STATUS_ACTIONS;
  protected readonly confirmation = folioStatusConfirmation;

  private readonly pendingFocus = signal<FocusTarget | null>(null);
  private readonly selectionStatus = viewChild<ElementRef<HTMLElement>>('selectionStatus');
  private readonly resultsRegion = viewChild<ElementRef<HTMLElement>>('resultsRegion');

  constructor() {
    // Tras confirmar o generar, el diálogo se cierra y su botón puede quedar deshabilitado o
    // desaparecer: el foco iría a <body>. Se espera a que no haya diálogos ni carga.
    effect(() => {
      const target = this.pendingFocus();
      if (!target || this.pendingStatus() || this.issuing() || this.page.isLoading()) return;
      const element = (target === 'selection' ? this.selectionStatus() : this.resultsRegion())
        ?.nativeElement;
      if (!element) return;
      untracked(() => this.pendingFocus.set(null));
      afterNextRender(() => element.focus(), { injector: this.injector });
    });
    // Una página fuera de rango (por ejemplo, tras caducar los últimos folios filtrados) lleva a la última.
    effect(() => {
      if (!this.page.hasValue()) return;
      const { items, total, page, pageSize } = this.page.value();
      if (items.length === 0 && total > 0 && page > 1) {
        void this.router.navigate([], {
          relativeTo: this.route,
          queryParams: toQueryParams({ ...this.query(), page: Math.ceil(total / pageSize) }),
          replaceUrl: true,
        });
      }
    });
  }

  protected search(filters: FolioFilterValues): void {
    this.navigate({ ...filters, page: 1, pageSize: this.query().pageSize });
  }

  protected clear(): void {
    this.navigate({ page: 1, pageSize: this.query().pageSize });
  }

  protected changePage(page: PageQuery): void {
    this.navigate({ ...this.query(), ...page });
  }

  protected toggle({ code, checked }: FolioToggle): void {
    this.selection.update((selection) => toggleCode(selection, code, checked));
  }

  protected toggleAllOnPage(checked: boolean): void {
    const items = this.result()?.items ?? [];
    this.selection.update((selection) => toggleAll(selection, items, checked));
  }

  protected openIssue(): void {
    this.generateError.set(null);
    this.issuing.set(true);
  }

  protected closeIssue(): void {
    if (!this.generating()) this.issuing.set(false);
  }

  protected generate(request: FolioBatchRequest): void {
    if (this.generating()) return;
    this.generateError.set(null);
    this.generating.set(true);
    this.repository
      .generateFolios(this.certificateId(), request)
      .pipe(
        finalize(() => this.generating.set(false)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (folios) => this.afterGenerate(folios),
        error: (failure: unknown) =>
          this.generateError.set(
            failure instanceof AppError
              ? failure.message
              : 'No pudimos generar los folios. Intenta de nuevo.',
          ),
      });
  }

  protected askStatus(status: FolioStatusChange): void {
    if (this.selectedCodes().length) this.pendingStatus.set(status);
  }

  protected cancelStatus(): void {
    if (!this.updating()) this.pendingStatus.set(null);
  }

  protected applyStatus(): void {
    const status = this.pendingStatus();
    const codes = this.selectedCodes();
    if (!status || !codes.length || this.updating()) return;
    this.updating.set(true);
    this.repository
      .updateFolioStatus(this.certificateId(), codes, status)
      .pipe(
        finalize(() => {
          this.updating.set(false);
          this.pendingStatus.set(null);
          this.pendingFocus.set('selection');
          this.page.reload();
          this.detail.reload();
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: () => {
          this.selection.set(new Set());
          this.toast.success(
            `${folioCountLabel(codes.length)} ${codes.length === 1 ? 'marcado' : 'marcados'} como "${status}".`,
          );
        },
        error: (failure: unknown) =>
          this.toast.error(
            failure instanceof AppError
              ? failure.message
              : 'No pudimos cambiar el estado de los folios. Intenta de nuevo.',
          ),
      });
  }

  protected async exportExcel(): Promise<void> {
    if (this.exporting()) return;
    this.exporting.set(true);
    try {
      const count = await this.exporter.exportFolios(this.certificateId());
      this.toast.success(`Excel descargado con ${folioCountLabel(count)}.`);
    } catch (failure) {
      this.toast.error(
        failure instanceof AppError
          ? failure.message
          : 'No pudimos exportar el archivo Excel. Intenta de nuevo.',
      );
    } finally {
      this.exporting.set(false);
    }
  }

  /**
   * Cierra el modal, avisa con el rango de códigos y lleva, sin filtros, a la página donde
   * empieza el lote, con sus folios marcados como nuevos.
   * TODO(Fase 5): asume que la API ordena los folios por código ascendente, como el repo local.
   */
  private afterGenerate(folios: readonly Folio[]): void {
    this.issuing.set(false);
    const first = folios[0]?.code;
    const last = folios[folios.length - 1]?.code;
    this.toast.success(
      folios.length === 1
        ? `1 folio generado: ${first}.`
        : `${folios.length} folios generados: ${first} a ${last}.`,
    );
    this.recentCodes.set(new Set(folios.map((folio) => folio.code)));
    const { pageSize } = this.query();
    // Los folios previos ocupan las posiciones 0…emitidos−1; el primero nuevo va después.
    const firstPage = Math.floor(this.issued() / pageSize) + 1;
    this.pendingFocus.set('results');
    this.detail.reload();
    this.navigate({ page: firstPage, pageSize });
  }

  private navigate(query: FolioFilterValues & PageQuery): void {
    const extras = { relativeTo: this.route, queryParams: toQueryParams({ ...query }) };
    // La misma búsqueda no cambia la URL: se vuelve a pedir solo la tabla.
    if (this.router.serializeUrl(this.router.createUrlTree([], extras)) === this.router.url) {
      this.page.reload();
      return;
    }
    void this.router.navigate([], extras);
  }
}
