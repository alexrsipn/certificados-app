import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Tarjeta de métrica (P03). `value` llega ya formateado (por ejemplo con `mxn`). */
@Component({
  selector: 'app-metric-card',
  templateUrl: './metric-card.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class MetricCard {
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly note = input<string>();
}
