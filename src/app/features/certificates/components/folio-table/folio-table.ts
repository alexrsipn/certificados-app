import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { MxnPipe } from '../../../../shared/pipes/mxn.pipe';
import { StatusBadge } from '../../../../shared/ui/status-badge/status-badge';
import { Folio } from '../../data/folio.model';
import { canChangeFolioStatus } from '../../data/folio-status.rules';
import { FOLIO_STATUS_TONE } from '../../data/status-tones';
import { selectionState } from '../../pages/folio-management/folio-selection';

export interface FolioToggle {
  readonly code: string;
  readonly checked: boolean;
}

/**
 * Tabla de folios de P04. Con `selectable` agrega la columna de selección: solo los folios
 * vigentes tienen casilla activa (documento base 7.2) y el encabezado marca los de la página.
 */
@Component({
  selector: 'app-folio-table',
  imports: [DatePipe, MxnPipe, StatusBadge],
  templateUrl: './folio-table.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class FolioTable {
  readonly items = input.required<readonly Folio[]>();
  readonly selectable = input(false);
  readonly selection = input<ReadonlySet<string>>(new Set());
  /** Folios del último lote emitido, marcados como nuevos. */
  readonly recent = input<ReadonlySet<string>>(new Set());
  readonly toggled = output<FolioToggle>();
  readonly toggledAll = output<boolean>();

  protected readonly tones = FOLIO_STATUS_TONE;
  protected readonly canSelect = canChangeFolioStatus;
  protected readonly state = computed(() => selectionState(this.selection(), this.items()));
  protected readonly anySelectable = computed(() => this.items().some(canChangeFolioStatus));

  protected checked(event: Event): boolean {
    return (event.target as HTMLInputElement).checked;
  }
}
