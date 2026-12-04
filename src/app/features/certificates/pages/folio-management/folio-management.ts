import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Marcador. P04, se construye en la Fase 3. */
@Component({
  selector: 'app-folio-management',
  templateUrl: './folio-management.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FolioManagement {}
