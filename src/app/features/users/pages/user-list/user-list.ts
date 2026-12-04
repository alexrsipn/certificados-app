import { ChangeDetectionStrategy, Component } from '@angular/core';

/** Marcador. P05, se construye en la Fase 4. */
@Component({
  selector: 'app-user-list',
  templateUrl: './user-list.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UserList {}
