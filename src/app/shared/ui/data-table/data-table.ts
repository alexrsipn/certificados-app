import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Contenedor de tablas: panel, scroll horizontal y estilos de `th`/`td`. Cada feature escribe
 * su `<table>` semántica dentro. Ranuras: `tableToolbar` (filtros), `tableEmpty` (se muestra
 * con `empty`) y `tableFooter` (paginador). `loading` cubre las filas sin quitarlas.
 */
@Component({
  selector: 'app-data-table',
  templateUrl: './data-table.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class DataTable {
  readonly loading = input(false);
  readonly empty = input(false);
}
