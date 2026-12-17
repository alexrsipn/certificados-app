import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Button } from '../../../../shared/ui/button/button';
import { USER_ROLES, USER_STATUSES, UserRole, UserStatus } from '../../data/user.model';
import { UserFilterValues } from '../../pages/user-list/user-query';

/** Filtros de P05: se aplican al enviar, no por tecla. */
@Component({
  selector: 'app-user-filters',
  imports: [ReactiveFormsModule, Button],
  templateUrl: './user-filters.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class UserFilters {
  /** Filtros vigentes (los de la URL); rellenan el formulario. */
  readonly value = input.required<UserFilterValues>();
  readonly search = output<UserFilterValues>();
  readonly cleared = output<void>();

  protected readonly roles = USER_ROLES;
  protected readonly statuses = USER_STATUSES;
  /** En pantallas < sm los filtros empiezan plegados. */
  protected readonly open = signal(false);
  protected readonly activeCount = computed(() => {
    const { search, role, status } = this.value();
    return [search, role, status].filter(Boolean).length;
  });

  protected readonly form = new FormGroup({
    search: new FormControl('', { nonNullable: true }),
    role: new FormControl<UserRole | ''>('', { nonNullable: true }),
    status: new FormControl<UserStatus | ''>('', { nonNullable: true }),
  });

  constructor() {
    effect(() => {
      const { search, role, status } = this.value();
      this.form.setValue({ search: search ?? '', role: role ?? '', status: status ?? '' });
    });
  }

  protected submit(): void {
    const { search, role, status } = this.form.getRawValue();
    this.open.set(false);
    this.search.emit({
      search: search.trim() || undefined,
      role: role || undefined,
      status: status || undefined,
    });
  }

  protected clear(): void {
    this.form.reset();
    this.cleared.emit();
  }
}
