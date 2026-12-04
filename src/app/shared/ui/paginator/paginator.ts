import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { PAGE_SIZE_OPTIONS, PageQuery } from '../../../core/pagination/page.model';
import { Button } from '../button/button';

/**
 * Pie de tabla con paginación de servidor: "Mostrando X de Y …", filas por página y
 * Anterior/Siguiente. Emite la nueva `PageQuery`; cambiar el tamaño vuelve a la página 1.
 */
@Component({
  selector: 'app-paginator',
  imports: [Button],
  templateUrl: './paginator.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class Paginator {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly total = input.required<number>();
  /** Sustantivo en plural para el resumen, por ejemplo "certificados". */
  readonly itemLabel = input('registros');
  readonly pageSizeOptions = input<readonly number[]>(PAGE_SIZE_OPTIONS);
  readonly pageChange = output<PageQuery>();

  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.pageSize())),
  );
  /** Filas de la página actual. */
  protected readonly shown = computed(() =>
    Math.max(0, Math.min(this.pageSize(), this.total() - (this.page() - 1) * this.pageSize())),
  );
  protected readonly hasPrevious = computed(() => this.page() > 1);
  protected readonly hasNext = computed(() => this.page() < this.pageCount());

  protected goTo(page: number): void {
    this.pageChange.emit({ page, pageSize: this.pageSize() });
  }

  protected changeSize(event: Event): void {
    const pageSize = Number((event.target as HTMLSelectElement).value);
    this.pageChange.emit({ page: 1, pageSize });
  }
}
