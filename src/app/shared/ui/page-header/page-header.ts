import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/** Encabezado de página con `<h1>`. Las acciones (botones) se proyectan a la derecha. */
@Component({
  selector: 'app-page-header',
  templateUrl: './page-header.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'block' },
})
export class PageHeader {
  readonly title = input.required<string>();
  readonly eyebrow = input<string>();
  readonly subtitle = input<string>();
}
