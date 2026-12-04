import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type EmptyStateIcon = 'document' | 'search' | 'users';

/**
 * Estado vacío de listas y tablas. Las acciones (por ejemplo "Limpiar filtros") se proyectan.
 */
@Component({
  selector: 'app-empty-state',
  templateUrl: './empty-state.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class EmptyState {
  readonly title = input.required<string>();
  readonly message = input<string>();
  readonly icon = input<EmptyStateIcon>('document');
}
