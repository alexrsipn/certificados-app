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
import { AuthService, HOME_PATH } from '../../../../core/auth/auth.service';
import { HasPermissionDirective } from '../../../../core/auth/has-permission.directive';
import { PERMISSIONS } from '../../../../core/auth/permissions';
import { SessionStore } from '../../../../core/auth/session.store';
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
import { UserFilters } from '../../components/user-filters/user-filters';
import { UserFormModal } from '../../components/user-form-modal/user-form-modal';
import { UserTable } from '../../components/user-table/user-table';
import { ManagedUser } from '../../data/user.model';
import { UsersRepository } from '../../data/users.repository';
import { UserFilterValues, hasUserFilters, readUserQuery } from './user-query';

/** P05 · Consultar usuarios. Filtros y página viven en la URL; P06 y P07 son modales. */
@Component({
  selector: 'app-user-list',
  imports: [
    Button,
    DataTable,
    EmptyState,
    HasPermissionDirective,
    PageHeader,
    Paginator,
    UserFilters,
    UserFormModal,
    UserTable,
  ],
  templateUrl: './user-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserList {
  private readonly repository = inject(UsersRepository);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly auth = inject(AuthService);
  private readonly session = inject(SessionStore);
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });

  protected readonly createPermission = PERMISSIONS.usuariosCrear;
  /** `'new'` para el alta, el usuario para la modificación, `null` sin modal. */
  protected readonly editing = signal<ManagedUser | 'new' | null>(null);
  protected readonly editingUser = computed(() => {
    const editing = this.editing();
    return editing === 'new' ? null : editing;
  });
  protected readonly newId = signal<string | null>(null);
  protected readonly query = computed(() => readUserQuery(this.params()));
  protected readonly filtered = computed(() => hasUserFilters(this.query()));

  protected readonly page = rxResource({
    params: () => this.query(),
    stream: ({ params }) => this.repository.list(params),
  });

  /** Mientras recarga se conservan las filas anteriores bajo el indicador de la tabla. */
  protected readonly result = linkedSignal<
    Page<ManagedUser> | undefined,
    Page<ManagedUser> | undefined
  >({
    source: () => (this.page.hasValue() ? this.page.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });
  protected readonly errorMessage = computed(() => {
    const error = this.page.error();
    if (!error) return null;
    return error instanceof AppError ? error.message : 'No pudimos cargar los usuarios.';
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
    effect(() => memory.remember('/usuarios', toQueryParams({ ...this.query() })));
  }

  protected onSaved(user: ManagedUser): void {
    const created = this.editing() === 'new';
    this.editing.set(null);
    this.toast.success(
      created ? `Usuario ${user.name} registrado.` : `Cambios de ${user.name} guardados.`,
    );
    if (created) this.revealNew(user.id);
    else if (user.id === this.session.user()?.id) this.refreshOwnSession();
    else this.page.reload();
  }

  protected search(filters: UserFilterValues): void {
    this.navigate({ ...filters, page: 1, pageSize: this.query().pageSize });
  }

  protected clear(): void {
    this.navigate({ page: 1, pageSize: this.query().pageSize });
  }

  protected changePage(page: PageQuery): void {
    this.navigate({ ...this.query(), ...page });
  }

  /**
   * Va sin filtros a la última página, donde queda el alta, y la marca como "Nuevo".
   * TODO(Fase 5): supone que el servidor ordena por ID; confirmar con la API.
   */
  private revealNew(id: string): void {
    this.newId.set(id);
    const { pageSize } = this.query();
    this.repository.list({ page: 1, pageSize }).subscribe(({ total }) => {
      this.navigate({ page: Math.ceil(total / pageSize), pageSize });
    });
  }

  /**
   * El ADMIN se modificó a sí mismo: se vuelve a pedir su sesión. Inactivo sale al login; sin
   * permiso de usuarios va al inicio; en otro caso sigue en la lista.
   */
  private refreshOwnSession(): void {
    this.auth.restore().subscribe(() => {
      if (!this.session.isAuthenticated()) this.auth.logout().subscribe();
      else if (!this.session.can(PERMISSIONS.usuariosConsultar)) {
        void this.router.navigateByUrl(HOME_PATH);
      } else this.page.reload();
    });
  }

  private navigate(query: UserFilterValues & PageQuery): void {
    const extras = { relativeTo: this.route, queryParams: toQueryParams({ ...query }) };
    // La misma búsqueda no cambia la URL: se vuelve a pedir solo la tabla.
    if (this.router.serializeUrl(this.router.createUrlTree([], extras)) === this.router.url) {
      this.page.reload();
      return;
    }
    void this.router.navigate([], extras);
  }
}
