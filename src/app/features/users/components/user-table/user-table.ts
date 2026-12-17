import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { SessionStore } from '../../../../core/auth/session.store';
import { PERMISSIONS } from '../../../../core/auth/permissions';
import { StatusBadge } from '../../../../shared/ui/status-badge/status-badge';
import { ROLE_TONE, USER_STATUS_TONE } from '../../data/status-tones';
import { ManagedUser } from '../../data/user.model';

/** Tabla de P05. El nombre y "Modificar" abren P07 si hay permiso. */
@Component({
  selector: 'app-user-table',
  imports: [DatePipe, StatusBadge],
  templateUrl: './user-table.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class UserTable {
  readonly items = input.required<readonly ManagedUser[]>();
  /** Usuario recién registrado. */
  readonly newId = input<string | null>(null);
  readonly edit = output<ManagedUser>();

  private readonly session = inject(SessionStore);
  protected readonly canEdit = this.session.can(PERMISSIONS.usuariosModificar);
  protected readonly selfId = this.session.user()?.id;
  protected readonly statusTones = USER_STATUS_TONE;
  protected readonly roleTones = ROLE_TONE;
}
